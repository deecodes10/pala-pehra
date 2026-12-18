import os
import sys
import json
import sqlite3

from pathlib import Path
from dotenv import load_dotenv

from strands import Agent, tool
from strands.models.gemini import GeminiModel

from database import DB_PATH


load_dotenv(
    Path(__file__).resolve().parent.parent / ".env"
)


LANGUAGES = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi"
}


APPROVED_ADVICE = {
    "monitor": "Check updated local weather before sunset.",

    "consult_expert": (
        "Consult a local agricultural officer about "
        "suitable frost protection."
    ),

    "prepare": (
        "Prepare suitable crop protection materials "
        "and prioritize vulnerable plants."
    ),

    "protect_nursery": (
        "Use suitable protective coverings for vegetable "
        "nurseries where recommended."
    ),

    "irrigation_check": (
        "Ask a local agricultural expert whether light "
        "evening irrigation is appropriate for the crop "
        "and soil conditions."
    ),

    "inspect": (
        "Inspect crops the following morning and "
        "record signs of frost or damage."
    )
}


def get_saved_prediction(prediction_id):

    with sqlite3.connect(DB_PATH) as conn:

        row = conn.execute(
            """
            SELECT forecast_json
            FROM predictions
            WHERE id = ?
            """,
            (prediction_id,)
        ).fetchone()

    if row is None:
        raise ValueError("Prediction not found")

    return json.loads(row[0])


def explain_prediction(
    prediction_id,
    question,
    lang="en",
    debug=False
):

    prediction = get_saved_prediction(prediction_id)

    language = LANGUAGES.get(lang, "English")

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is missing")

    model = GeminiModel(
        client_args={"api_key": api_key},
        model_id=os.getenv(
            "GEMINI_MODEL",
            "gemini-3.1-flash-lite"
        )
    )


    @tool
    def get_frost_assessment() -> dict:
        """Retrieve the saved weather forecast and frost risk."""

        if debug:
            print("Tool executed: get_frost_assessment")

        return {
            "risk": prediction["risk"],
            "critical_hour": prediction["critical_hour"],
            "hourly_analysis": prediction["hourly_analysis"],
            "crop_context": prediction.get("crop_context", {})
        }


    @tool
    def get_protection_plan() -> list:
        """Retrieve the curated protection plan for this prediction."""

        if debug:
            print("Tool executed: get_protection_plan")

        return [
            {
                "precaution": APPROVED_ADVICE[item["id"]],
                "source": item.get("source")
            }
            for item in prediction.get("recommendations", [])
            if item["id"] in APPROVED_ADVICE
        ]


    agent = Agent(

        model=model,

        tools=[
            get_frost_assessment,
            get_protection_plan
        ],

        callback_handler=None,

        system_prompt=f"""
        You are Pala Pehra, an agricultural frost-risk assistant.

        Respond in {language} using simple, farmer-friendly language.

        Use the tools to retrieve the saved assessment
        and curated protection plan.

        Never invent weather data, change the risk category,
        or claim that the forecast guarantees crop safety.

        Never invent agricultural precautions.

        Explain only the provided recommendations.

        Do not prescribe chemical dosages or unconditional irrigation.

        Explain that the risk is a forecast-based estimate.

        If information is unavailable, say so honestly.

        Keep answers concise and relevant to frost protection.
        """
    )

    response = agent(question)

    return str(response)


if __name__ == "__main__":

    prediction_id = int(sys.argv[1])

    answer = explain_prediction(
        prediction_id=prediction_id,
        question=(
            "Explain my frost risk tonight and summarize "
            "my protection plan."
        ),
        lang="en",
        debug=True
    )

    print("\nPALA PEHRA AI:\n")
    print(answer)