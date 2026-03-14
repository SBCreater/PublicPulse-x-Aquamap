import requests, os

def get_rainfall(lat, lng):
    key = os.getenv("OPENWEATHER_KEY", "")
    if not key:
        return 0
    try:
        url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lng}&appid={key}"
        data = requests.get(url, timeout=3).json()
        return data.get("rain", {}).get("1h", 0)
    except:
        return 0

def compute_risk(base_risk, rainfall_mm):
    rain_boost = min(rainfall_mm * 3, 30)
    return min(base_risk + rain_boost, 100)