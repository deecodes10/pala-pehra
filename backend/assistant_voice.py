"""On-demand speech for Pala Pehra assistant answers."""
import asyncio
import logging
from typing import Literal

from fastapi import APIRouter, HTTPException, Response
from pydantic import BaseModel, Field

router = APIRouter()
logger = logging.getLogger(__name__)

VOICES = {
    "en": "en-IN-NeerjaNeural",
    "hi": "hi-IN-SwaraNeural",
    "mr": "mr-IN-AarohiNeural",
}


class AssistantVoiceRequest(BaseModel):
    text: str = Field(min_length=1, max_length=12000)
    lang: Literal["en", "hi", "mr"] = "en"


@router.post("/api/assistant/voice")
async def assistant_voice(request: AssistantVoiceRequest):
    text = request.text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Answer is empty.")

    # Keep the frost engine operational even if speech isn't installed.
    try:
        import edge_tts
    except ImportError:
        raise HTTPException(status_code=503, detail="Speech service is not installed.")

    async def synthesize():
        speech = edge_tts.Communicate(text, VOICES[request.lang], rate="-10%")
        audio = bytearray()
        async for packet in speech.stream():
            if packet["type"] == "audio":
                audio.extend(packet["data"])
        return bytes(audio)

    try:
        content = await asyncio.wait_for(synthesize(), timeout=45)
        if not content:
            raise RuntimeError("Speech service returned no audio")
    except Exception:
        logger.warning("Assistant audio generation failed", exc_info=True)
        raise HTTPException(status_code=503, detail="Voice generation is temporarily unavailable.")

    return Response(
        content=content,
        media_type="audio/mpeg",
        headers={"Cache-Control": "no-store"},
    )
