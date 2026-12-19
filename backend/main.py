import requests
from fastapi import FastAPI, HTTPException, Query
from predict import predict_frost
from pydantic import BaseModel, Field
from database import init_db, save_prediction, get_predictions
from geocoding import search_locations
from typing import Literal
from advisory import get_recommendations



app = FastAPI(
    title="Pala Pehra API",
    description="Multilingual frost early-warning system",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "project": "Pala Pehra",
        "status": "Backend running"
    }


@app.get("/api/risk")
def get_risk(
    latitude: float = Query(..., ge=-90, le=90),
    longitude: float = Query(..., ge=-180, le=180)
):
    try:
        return predict_frost(latitude, longitude)

    except requests.RequestException:
        raise HTTPException(
            status_code=502,
            detail="Unable to retrieve weather or risk data"
        )
init_db()


class PredictionRequest(BaseModel):
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

    crop: Literal[
        "potato", "mustard", "wheat",
        "peas", "grapes", "tomato", "other"
    ] = "other"

    stage: Literal[
        "seedling", "vegetative", "flowering",
        "fruiting", "mature", "unknown"
    ] = "unknown"


@app.post("/api/predictions")
def create_prediction(data: PredictionRequest):

    result = get_risk(data.latitude, data.longitude)

    result["crop_context"] = {
        "crop": data.crop,
        "stage": data.stage,
        "sensitive_stage": data.stage in [
            "seedling", "flowering"
        ]
    }

    result["recommendations"] = get_recommendations(
        result["risk"],
        data.crop,
        data.stage
    )

    prediction_id = save_prediction(
        data.latitude,
        data.longitude,
        result
    )

    return {
        "prediction_id": prediction_id,
        **result
    }

    prediction_id = save_prediction(
        data.latitude,
        data.longitude,
        result
    )

    return {
        "prediction_id": prediction_id,
        **result
    }
    return {
        "prediction_id": prediction_id,
        **result
    }
    
@app.get("/api/predictions")
def prediction_history():
    return get_predictions()    
@app.get("/api/locations")
def find_locations(
    name: str = Query(..., min_length=2, max_length=100)
):
    try:
        return search_locations(name)

    except requests.RequestException:
        raise HTTPException(
            status_code=502,
            detail="Unable to search locations"
        )
class AssistantRequest(BaseModel):

    prediction_id: int = Field(gt=0)

    question: str = Field(
        min_length=1,
        max_length=300
    )

    lang: Literal["en", "hi", "mr"] = "en"


@app.post("/api/assistant")
def ask_assistant(data: AssistantRequest):

    try:

        from agent import explain_prediction

        answer = explain_prediction(
            prediction_id=data.prediction_id,
            question=data.question,
            lang=data.lang
        )

        return {
            "prediction_id": data.prediction_id,
            "answer": answer
        }

    except ValueError as error:

        if str(error) == "Prediction not found":
            raise HTTPException(
                status_code=404,
                detail="Prediction not found"
            )

        raise HTTPException(
            status_code=503,
            detail="AI assistant is temporarily unavailable"
        )

    except Exception as error:

        print("Assistant error:", type(error).__name__)

        raise HTTPException(
            status_code=503,
            detail="AI assistant is temporarily unavailable"
        )
if __package__:
    from .assistant_voice import router as voice_router
else:
    from assistant_voice import router as voice_router

app.include_router(voice_router)