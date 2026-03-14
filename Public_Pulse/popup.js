// --- Supabase Setup ---
const SUPABASE_URL = 'https://sndynnioudgvrsdihyij.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuZHlubmlvdWRndnJzZGloeWlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNDA1MDAsImV4cCI6MjA4ODkxNjUwMH0.wLzvHZv5z8r1_FE4VIfRGfFKAH1_4LwT7rC_0aAUe-s';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let map, marker, selectedLat, selectedLng;
let selectedSeverity = 3; // Default to 'Severe'

// Show Custom Alert
function showMessage(msg, type) {
    const box = document.getElementById('message-box');
    const text = document.getElementById('message-text');
    text.innerText = msg;
    text.style.color = (type === 'success') ? "#4ade80" : "#f87171";
    box.classList.remove('hidden');
}

// Handle Severity Selection
window.selectSev = (val) => {
    selectedSeverity = val;
    const btns = document.querySelectorAll('.sev-btn');
    btns.forEach((btn, index) => {
        btn.classList.toggle('selected', index === val - 1);
    });
};

// Toggle UI Views
function handleTopicChange() {
    const topic = document.getElementById('topic-selector').value;
    const aquaView = document.getElementById('aquamap-view');
    const stdView = document.getElementById('standard-view');
    const genFields = document.getElementById('general-fields');

    aquaView.classList.add('hidden');
    stdView.classList.add('hidden');
    genFields.classList.add('hidden');

    if (topic === 'Water Logging') {
        aquaView.classList.remove('hidden');
        genFields.classList.remove('hidden');
        // Fix for Leaflet rendering inside a previously hidden div
        setTimeout(() => {
            if(!map) initMap();
            map.invalidateSize();
        }, 200);
    } else if (topic) {
        stdView.classList.remove('hidden');
        genFields.classList.remove('hidden');
    }
}

// Initialize Map
function initMap() {
    map = L.map('map-container').setView([28.6139, 77.2090], 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(map);

    map.on('click', async (e) => {
        const { lat, lng } = e.latlng;
        selectedLat = lat; selectedLng = lng;
        document.getElementById('latitude').value = lat.toFixed(5);
        document.getElementById('longitude').value = lng.toFixed(5);

        if(marker) marker.remove();
        marker = L.marker(e.latlng).addTo(map);
        
        // Reverse Geocode to get street name
        try {
            const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await res.json();
            document.getElementById('location-name-map').value = data.display_name.split(',')[0];
        } catch(err) { console.error("Geocoding failed", err); }
    });
}

// Submit Data
document.getElementById('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = JSON.parse(localStorage.getItem('aquamap_user'));
    if(!user) return showMessage("Registration required! Go to landing page.", "error");

    const topic = document.getElementById('topic-selector').value;
    const isAqua = topic === 'Water Logging';
    const tableName = isAqua ? 'reports' : 'problems';
    
    const payload = {
        reported_by: user.username,
        topic: topic,
        lat: isAqua ? selectedLat : null,
        lng: isAqua ? selectedLng : null,
        location_name: isAqua ? document.getElementById('location-name-map').value : document.getElementById('location-status').value,
        description: isAqua ? "Water Logging Report" : document.getElementById('problem-description').value,
        severity: isAqua ? selectedSeverity : null
    };

    const btn = document.getElementById('submit-button');
    btn.disabled = true;

    const { error } = await supabaseClient.from(tableName).insert([payload]);
    
    if(error) showMessage("Submission failed: " + error.message, "error");
    else {
        showMessage("Feedback successfully submitted!", "success");
        document.getElementById('uploadForm').reset();
        handleTopicChange();
    }
    btn.disabled = false;
});

// Init listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('topic-selector').addEventListener('change', handleTopicChange);
});