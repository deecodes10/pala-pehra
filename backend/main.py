import requests

from fastapi import FastAPI, HTTPException, Query
from predict import predict_frost
from pydantic import BaseModel, Field
from database import init_db, save_prediction, get_predictions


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


@app.post("/api/predictions")
def create_prediction(data: PredictionRequest):

    result = get_risk(data.latitude, data.longitude)

    prediction_id = save_prediction(
        data.latitude,
        data.longitude,
        result
    )

    return {
        "prediction_id": prediction_id,
        **result
    }
@app.get("/api/predictions")
def prediction_history():
    return get_predictions()    