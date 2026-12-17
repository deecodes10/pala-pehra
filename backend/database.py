import sqlite3
from pathlib import Path
import json
from datetime import datetime, timezone

DB_PATH = Path(__file__).resolve().parent / "pala_pehra.db"


def init_db():

    with sqlite3.connect(DB_PATH) as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS predictions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                latitude REAL NOT NULL,
                longitude REAL NOT NULL,
                created_at TEXT NOT NULL,
                forecast_time TEXT NOT NULL,
                risk TEXT NOT NULL,
                temperature REAL NOT NULL,
                adjusted_temperature REAL NOT NULL,
                forecast_json TEXT NOT NULL
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                prediction_id INTEGER NOT NULL UNIQUE,
                frost_observed INTEGER NOT NULL
                    CHECK (frost_observed IN (0, 1)),
                submitted_at TEXT NOT NULL,
                FOREIGN KEY (prediction_id)
                    REFERENCES predictions(id)
            )
        """)

        conn.commit()

def save_prediction(latitude, longitude, result):

    critical = result["critical_hour"]

    with sqlite3.connect(DB_PATH) as conn:

        cursor = conn.execute("""
            INSERT INTO predictions (
                latitude,
                longitude,
                created_at,
                forecast_time,
                risk,
                temperature,
                adjusted_temperature,
                forecast_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            latitude,
            longitude,
            datetime.now(timezone.utc).isoformat(),
            critical["time"],
            result["risk"],
            critical["temperature"],
            critical["adjusted_temperature"],
            json.dumps(result)
        ))

        conn.commit()

        return cursor.lastrowid
def get_predictions():

    with sqlite3.connect(DB_PATH) as conn:

        conn.row_factory = sqlite3.Row

        rows = conn.execute("""
            SELECT id, latitude, longitude,
                   created_at, forecast_time,
                   risk, temperature,
                   adjusted_temperature
            FROM predictions
            ORDER BY id DESC
            LIMIT 50
        """).fetchall()

        return [dict(row) for row in rows]
        
if __name__ == "__main__":
    init_db()
    print("Database initialized successfully!")