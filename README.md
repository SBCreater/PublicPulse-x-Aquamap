# AquaMap x Public Pulse

An AI-powered urban resilience platform for monitoring waterlogging and infrastructure issues.

## Modules

### AquaMap
Uses an Isolation Forest model trained on:
- Elevation
- Humidity
- Temperature
- Rainfall

to predict **waterlogging risk scores** and visualize them on a **Leaflet map**.

### Public Pulse
A citizen reporting platform where users can report infrastructure problems such as:
- Waterlogging
- Road damage
- Garbage issues
- Drain blockage

Reports are geotagged and stored in Supabase.

## Tech Stack

Frontend
- HTML
- Leaflet.js

Backend
- Python
- Supabase
- PostGIS

APIs
- OpenWeather API

Machine Learning
- Isolation Forest

## Project Structure

```
AquaMap
Public_Pulse
Trained_Model
index.html
```

## Features

- Real-time weather data integration
- AI-based flood risk prediction
- Citizen issue reporting
- Geospatial visualization

## Future Improvements

- Mobile app integration
- Real-time government dashboards
- Automated drainage alerts
