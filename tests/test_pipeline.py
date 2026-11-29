"""Checks for the demand planner. Run from the repo folder:  python -m unittest -v

Needs the three CSVs in data/ and the saved model in model/. Makes no paid API calls:
the LLM is replaced by mocks wherever it would be called.
"""
import json
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
os.chdir(ROOT)

import llm  # noqa: E402
import rules  # noqa: E402
from features import FEATURES, MODEL_DIR, TARGET, build_features, load_raw  # noqa: E402

METRICS = json.loads((MODEL_DIR / "metrics.json").read_text())
BAND = METRICS["band_pct_error"]


class DecisionTiers(unittest.TestCase):
    """Same forecast, three inventory levels -> three decisions (the demo's worked example)."""

    forecast, recent = 37867.198947880985, 24061.14

    def run_tier(self, on_hand):
        return rules.decide(self.forecast, on_hand, 0.15, self.recent, False, BAND)

    def test_stockout(self):
        d = self.run_tier(24100)
        self.assertEqual(d["tier"], "STOCKOUT RISK")
        self.assertEqual(round(d["target_stock"]), 43547)
        self.assertEqual(round(d["action_amount"]), 19447)
        self.assertAlmostEqual(d["weeks_of_cover"], 0.64, places=2)

    def test_balanced(self):
        d = self.run_tier(50000)
        self.assertEqual(d["tier"], "BALANCED")
        self.assertEqual(d["action_amount"], 0.0)

    def test_overstock(self):
        d = self.run_tier(120000)
        self.assertEqual(d["tier"], "OVERSTOCK RISK")
        self.assertEqual(round(d["action_amount"]), 76453)

    def test_boundaries(self):
        target = self.forecast * 1.15
        self.assertEqual(self.run_tier(target)["tier"], "BALANCED")              # at target: not short
        self.assertEqual(self.run_tier(1.5 * target)["tier"], "BALANCED")        # at 1.5x: not over
        self.assertEqual(self.run_tier(1.5 * target + 1)["tier"], "OVERSTOCK RISK")

    def test_spike_flag_and_negative_forecast(self):
        self.assertTrue(any("spike" in f for f in self.run_tier(24100)["flags"]))
        self.assertEqual(rules.decide(-50, 100, 0.15, 0, False, BAND)["forecast"], 0.0)

    def test_range_uses_validation_band(self):
        d = self.run_tier(24100)
        self.assertAlmostEqual(d["range_low"], self.forecast * (1 - BAND))
        self.assertAlmostEqual(d["range_high"], self.forecast * (1 + BAND))

    def test_prompt_scope_and_wording(self):
        d = self.run_tier(24100)
        p = rules.build_prompt(d, 1, 1, "A", pd.Timestamp("2012-11-02"), 0.15, 18342.28, BAND)
        self.assertIn("whole store", p)
        self.assertIn("not a probability", p)
        self.assertNotIn("likely range", p)
        self.assertIn("$19,447", p)
        self.assertIn("whole-store total", rules.SYSTEM_PROMPT)


class SavedModel(unittest.TestCase):
    """The saved model loads and predicts without any training code running."""

    def test_loads_and_reproduces_traced_prediction(self):
        with mock.patch("sklearn.neural_network.MLPRegressor.fit", side_effect=AssertionError("retrained")):
            model = joblib.load(MODEL_DIR / "sales_model.joblib")
            sales, context, stores = load_raw()
            df = build_features(sales, context, stores)
            row = df[(df.Store == 1) & (df.Dept == 1) & (df.Date == "2012-10-26")]
            pred = float(model.predict(row[FEATURES])[0])
        self.assertAlmostEqual(pred, 27311.98, places=1)
        self.assertAlmostEqual(row[TARGET].iloc[0], 27390.81, places=2)

    def test_app_never_imports_training(self):
        src = (ROOT / "app.py").read_text(encoding="utf-8")
        self.assertNotIn("import train", src)
        self.assertNotIn(".fit(", src)


class LLMFailures(unittest.TestCase):
    """Simulated failures of the one API call (no network)."""

    def test_missing_key(self):
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": ""}):
            with self.assertRaises(llm.LLMNotConfigured):
                llm.generate_memo("s", "u")

    def test_connection_error_becomes_runtime_error(self):
        import anthropic
        client = mock.MagicMock()
        client.beta.messages.create.side_effect = anthropic.APIConnectionError(request=mock.MagicMock())
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "test"}), \
                mock.patch("anthropic.Anthropic", return_value=client):
            with self.assertRaises(RuntimeError):
                llm.generate_memo("s", "u")
        kwargs = client.beta.messages.create.call_args.kwargs
        self.assertEqual(kwargs["model"], "claude-opus-5-5")
        self.assertEqual(kwargs["fallbacks"], "default")

    def test_refusal_becomes_runtime_error(self):
        client = mock.MagicMock()
        client.beta.messages.create.return_value = mock.MagicMock(stop_reason="refusal", content=[])
        with mock.patch.dict(os.environ, {"ANTHROPIC_API_KEY": "test"}), \
                mock.patch("anthropic.Anthropic", return_value=client):
            with self.assertRaises(RuntimeError):
                llm.generate_memo("s", "u")


class AppWithoutLLM(unittest.TestCase):
    """Runs the real Streamlit script; the LLM call raises, forecast and decision must still show."""

    def test_forecast_and_decision_survive_llm_failure(self):
        from streamlit.testing.v1 import AppTest
        with mock.patch.object(llm, "generate_memo", side_effect=RuntimeError("simulated outage")):
            at = AppTest.from_file(str(ROOT / "app.py"), default_timeout=180)
            at.run()
            at.sidebar.number_input[3].set_value(24100.0)   # inventory on hand
            at.sidebar.button[0].click()
            at.run()
        self.assertFalse(at.exception)
        self.assertEqual(at.metric[0].value, "$37,867")
        self.assertIn("Stockout risk", at.error[0].value)
        self.assertIn("19,447", at.error[0].value)
        self.assertTrue(any("simulated outage" in w.value for w in at.warning))


if __name__ == "__main__":
    unittest.main(verbosity=2)
