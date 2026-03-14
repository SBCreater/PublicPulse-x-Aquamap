from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from hotspots import HOTSPOTS
from risk_score import compute_risk, get_rainfall
import sqlite3
from dotenv import load_dotenv
load_dotenv()

app = FastAPI(title="AquaMap API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "aquamap.db"

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("""CREATE TABLE IF NOT EXISTS reports (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lat REAL NOT NULL,
        lng REAL NOT NULL,
        description TEXT,
        severity INTEGER DEFAULT 1,
        location_name TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )""")
    conn.commit()
    return conn

@app.get("/")
def root():
    return {"status": "AquaMap API running"}

@app.get("/hotspots")
def get_hotspots():
    result = []
    for spot in HOTSPOTS:
        rain = get_rainfall(spot["lat"], spot["lng"])
        live_risk = compute_risk(spot["risk"], rain)
        result.append({**spot, "risk": round(live_risk), "rainfall_mm": rain})
    return result

@app.get("/reports")
def get_reports():
    db = get_db()
    rows = db.execute(
        "SELECT id, lat, lng, description, severity, location_name, timestamp FROM reports ORDER BY timestamp DESC LIMIT 50"
    ).fetchall()
    return [dict(r) for r in rows]

@app.post("/report")
def add_report(data: dict):
    db = get_db()
    db.execute(
        "INSERT INTO reports (lat, lng, description, severity, location_name) VALUES (?,?,?,?,?)",
        (data.get("lat"), data.get("lng"), data.get("description", ""),
         data.get("severity", 1), data.get("location_name", "Unknown"))
    )
    db.commit()
    return {"status": "ok", "message": "Report submitted successfully"}

@app.get("/stats")
def get_stats():
    db = get_db()
    total = db.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
    severe = db.execute("SELECT COUNT(*) FROM reports WHERE severity = 3").fetchone()[0]
    high_risk = [s for s in HOTSPOTS if s["risk"] >= 70]
    return {
        "total_reports": total,
        "severe_reports": severe,
        "high_risk_zones": len(high_risk),
        "total_zones_monitored": len(HOTSPOTS)
    }