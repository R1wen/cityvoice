"""
Gemini 1.5 Flash integration stub.
Implement once GEMINI_API_KEY is available.
"""
import os

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-1.5-flash"


async def classify_report(title: str, description: str) -> dict:
    """
    Classify a report using Gemini 1.5 Flash.
    Returns suggested category and a short AI summary.
    """
    if not GEMINI_API_KEY:
        return {
            "category": "uncategorized",
            "summary": "AI classification unavailable — GEMINI_API_KEY not set.",
        }

    # TODO: implement
    # import google.generativeai as genai
    # genai.configure(api_key=GEMINI_API_KEY)
    # model = genai.GenerativeModel(GEMINI_MODEL)
    # response = model.generate_content(...)
    raise NotImplementedError("Gemini integration pending")
