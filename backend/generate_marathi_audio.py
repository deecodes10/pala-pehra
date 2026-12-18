import asyncio
import edge_tts
from pathlib import Path


AUDIO_DIR = (
    Path(__file__).resolve().parent.parent
    / "frontend"
    / "public"
    / "audio"
    / "mr"
)

VOICE = "mr-IN-AarohiNeural"

title = "आपली दंव संरक्षण योजना."

before = "रात्र होण्यापूर्वी."

monitor = (
    "सूर्यास्तापूर्वी स्थानिक हवामानाचा "
    "नवीन अंदाज तपासा."
)

consult = (
    "पिकाचे दंवापासून संरक्षण करण्यासाठी "
    "स्थानिक कृषी अधिकाऱ्यांचा सल्ला घ्या."
)

prepare = (
    "तापमान कमी होण्यापूर्वी पिकाच्या "
    "संरक्षणासाठी योग्य साहित्य तयार ठेवा. "
    "संवेदनशील रोपांना प्राधान्य द्या."
)

nursery = (
    "रोपे भाजीपाल्याच्या रोपवाटिकेत असल्यास "
    "सल्ल्यानुसार योग्य आच्छादन किंवा पेंढा वापरा."
)

irrigation = (
    "संध्याकाळचे हलके सिंचन आपल्या पिकासाठी "
    "आणि जमिनीसाठी योग्य आहे का, याबाबत "
    "कृषी तज्ज्ञांचा सल्ला घ्या."
)

morning = "उद्या सकाळी."

inspect = (
    "पिकावर दंव किंवा नुकसानाची चिन्हे तपासा "
    "आणि निरीक्षणांची नोंद करा."
)

disclaimer = (
    "स्थानिक कृषी सल्ल्याचे पालन करा. "
    "हा अंदाज आहे, पिकाच्या सुरक्षिततेची हमी नाही."
)


plans = {

    "low": [
        monitor
    ],

    "elevated": [
        monitor,
        consult,
        prepare
    ],

    "nursery": [
        monitor,
        consult,
        prepare,
        nursery
    ],

    "irrigation": [
        monitor,
        consult,
        prepare,
        irrigation
    ]
}


async def generate_audio():

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    for name, precautions in plans.items():

        text = " ".join([
            title,
            before,
            *precautions,
            morning,
            inspect,
            disclaimer
        ])

        output = AUDIO_DIR / f"{name}.mp3"

        speech = edge_tts.Communicate(
            text,
            VOICE,
            rate="-10%"
        )

        await speech.save(str(output))

        print(f"Generated: {output.name}")


if __name__ == "__main__":
    asyncio.run(generate_audio())