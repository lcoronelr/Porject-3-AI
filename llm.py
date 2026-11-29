"""The one LLM API call: Claude writes the replenishment memo.

The API key is read from a local .env file (ANTHROPIC_API_KEY=...), never
written in the code.
"""
import os

import anthropic
from dotenv import load_dotenv

load_dotenv()
MODEL = "claude-opus-5-5"


class LLMNotConfigured(Exception):
    pass


def generate_memo(system_prompt, user_prompt):
    """Send the rule layer's prompt to Claude and return the memo text."""
    if not os.environ.get("ANTHROPIC_API_KEY"):
        raise LLMNotConfigured(
            "No API key found. Create a file named .env next to app.py containing "
            "ANTHROPIC_API_KEY=your-key, then restart the app.")
    client = anthropic.Anthropic()
    try:
        response = client.beta.messages.create(
            model=MODEL,
            max_tokens=16000,
            output_config={"effort": "low"},   # a short memo does not need deep reasoning
            system=system_prompt,
            messages=[{"role": "user", "content": user_prompt}],
            # If Claude's safety checks decline the request, the API retries it on a
            # suitable fallback model inside the same call instead of returning nothing.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
    except anthropic.AuthenticationError:
        raise RuntimeError("The API key in .env was rejected. Check it is correct and active.")
    except anthropic.RateLimitError:
        raise RuntimeError("Rate limited by the API. Wait a minute and run again.")
    except anthropic.APIStatusError as e:
        raise RuntimeError(f"The Claude API returned an error ({e.status_code}): {e.message}")
    except anthropic.APIConnectionError:
        raise RuntimeError("Could not reach the Claude API. Check the internet connection.")

    if response.stop_reason == "refusal":
        raise RuntimeError("Claude declined to write this memo.")
    text = "".join(block.text for block in response.content if block.type == "text").strip()
    if not text:
        raise RuntimeError("Claude returned an empty response.")
    return text
