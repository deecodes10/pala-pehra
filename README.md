# Pala Pehra ❄️

*A little warmth for every cold night.*

An explainable, multilingual frost early-warning companion that helps Indian farmers protect winter crops before frost arrives.

Built for **WeMakeDevs Winter Hacks 2026 (17–20 December)**.

![Pala Pehra winter landscape](frontend/public/images/winter-farm.png)

## Features

- Location-based overnight frost forecasts using Open-Meteo.
- Colour-coded risk alerts: 🟢 Low, 🟠 Moderate, 🔴 High.
- Crop- and growth-stage-aware protection plans.
- English, Hindi and Marathi support with voice assistance.
- Context-aware AI assistant for farmers' questions.
- Cozy winter-inspired interface with subtle animations.

## Architecture

![System architecture](docs/architecture.png)

**Tech stack:** React, Vite, FastAPI, Python, SQLite, AWS SAM, AWS Lambda runtime, Docker, Strands Agents, Gemini and Edge TTS.

The frost engine runs locally using AWS SAM and the Lambda runtime in Docker. Strands Agents orchestrates the AI assistant using Gemini. This prototype is not deployed to the AWS cloud.

## Frost prediction and validation

An experimental, explainable heuristic estimates overnight risk from forecast temperature, cloud cover and wind. Dew point provides additional context. The AI assistant explains the result rather than calculating the risk.

- **18 automated tests passed.**
- **93 nights evaluated** across Srinagar, Ludhiana and Nashik in January 2026.
- **28 detected freezing-air events, 0 misses and 3 false alarms.**
- **96.8% agreement** with the historical freezing-air reference.

The temperature-only baseline achieved identical results. These are freezing-air proxy results, not verified field-frost accuracy.

[Validation results](reports/backtest_summary.json) · [Detailed data](reports/backtest_results.csv)

## Getting started

Install Python 3.12, Node.js, AWS SAM CLI and Docker Desktop.

Clone the repository and install dependencies in PowerShell:

```powershell
git clone https://github.com/deecodes10/pala-pehra.git
cd pala-pehra
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install fastapi uvicorn requests python-dotenv strands-agents google-genai edge-tts
```

Create a private root `.env` file with `GEMINI_API_KEY=your_key_here` (check the variable name in `backend/agent.py`). Never commit it.

Start Docker Desktop and use three separate terminals from the project root. Activate the virtual environment for the Python backend.

**Terminal 1 — Frost engine**

```powershell
cd aws
sam build
sam local start-api --port 3001
```

**Terminal 2 — Backend**

```powershell
python -m uvicorn main:app --app-dir backend --reload --port 8000
```

**Terminal 3 — Frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**.

## Acknowledgements and limitations

Weather data: [Open-Meteo](https://open-meteo.com/). Agricultural guidance: [FAO](https://www.fao.org/4/y7223e/y7223e07.htm) and [IMD](https://mausam.imd.gov.in/). AI-assisted coding, debugging, documentation and original winter artwork: ChatGPT. Assistant model: Gemini. Speech: Edge TTS. Third-party assets and dependencies retain their respective licences and terms.

Pala Pehra is an experimental screening tool that complements, rather than replaces, official agricultural advisories. Field-level validation and automated alerts are future work.

**Predict early. Protect crops.**
