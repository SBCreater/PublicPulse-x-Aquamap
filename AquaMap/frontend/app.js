// frontend/app.js
const map = L.map('map').setView([28.6139, 77.2090], 11);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap'
}).addTo(map);

// Add to app.js
function getRiskColor(risk) {
  if (risk >= 70) return '#E24B4A';
  if (risk >= 45) return '#EF9F27';
  return '#639922';
}

function plotSpots(spots) {
  spots.forEach(s => {
    L.circleMarker([s.lat, s.lng], {
      radius: 14,
      fillColor: getRiskColor(s.risk),
      color: '#fff',
      weight: 2,
      fillOpacity: 0.85
    }).addTo(map).bindPopup(`<b>${s.name}</b><br>Risk: ${s.risk}%`);
  });

  // heatmap layer
  const heat = spots.map(s => [s.lat, s.lng, s.risk / 100]);
  L.heatLayer(heat, { radius: 40, blur: 30 }).addTo(map);
}