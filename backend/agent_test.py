import os

from pathlib import Path
from dotenv import load_dotenv

from strands import Agent, tool
from strands.models.gemini import GeminiModel


load_dotenv(
    Path(__file__).resolve().parent.parent / ".env"
)

api_key = os.getenv("GEMINI_API_KEY")

model = GeminiModel(
    client_args={"api_key": api_key},
    model_id=os.getenv(
        "GEMINI_MODEL",
        "gemini-3.1-flash-lite"
    )
)


@tool
def get_project_status() -> str:
    """Return the current project status."""

    return "Pala Pehra frost engine is operational."


agent = Agent(
    model=model,
    tools=[get_project_status],
    system_prompt=(
        "You are Pala Pehra, a helpful agricultural assistant. "
        "Use the available tools when requested."
    )
)


if __name__ == "__main__":

    agent(
        "Call get_project_status and tell me its result."
    )