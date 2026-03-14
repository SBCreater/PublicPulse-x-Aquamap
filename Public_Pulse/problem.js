/**
 * problem.js - With Registration Flow + AquaMap Grid & Supabase Routing
 */

// --- 1. Supabase Configuration ---
const SUPABASE_URL = 'https://sndynnioudgvrsdihyij.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuZHlubmlvdWRndnJzZGloeWlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNDA1MDAsImV4cCI6MjA4ODkxNjUwMH0.wLzvHZv5z8r1_FE4VIfRGfFKAH1_4LwT7rC_0aAUe-s';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// --- 2. State Variables ---
let map;
let marker;
let selectedLat = null;
let selectedLng = null;
let selectedSeverity = 3;

// Registration state
let pendingUser = null;
let currentOtp = null;


// =============================================
// REGISTRATION LOGIC
// =============================================

function getUser() {
    try { return JSON.parse(localStorage.getItem('aquamap_user')); }
    catch { return null; }
}

function saveUser(u) {
    localStorage.setItem('aquamap_user', JSON.stringify(u));
}

function goToStep(n) {
    document.querySelectorAll('.reg-step').forEach(s => s.classList.remove('active'));
    document.getElementById(`reg-step-${n}`).classList.add('active');
}

function sendOtp() {
    const phone = document.getElementById('reg-phone').value.trim();

    if (!/^\d{10}$/.test(phone)) {
        alert('Please enter a valid 10-digit mobile number.');
        return;
    }

    pendingUser  = { phone: '+91' + phone };
    currentOtp   = String(Math.floor(100000 + Math.random() * 900000));

    // Show debug OTP hint (remove in production)
    document.getElementById('otp-debug-hint').textContent = 'DEBUG OTP: ' + currentOtp;

    goToStep(2);
    setTimeout(() => document.getElementById('otp-0').focus(), 100);
};

function otpInput(index) {
    const box = document.getElementById('otp-' + index);
    if (box.value && index < 5) {
        document.getElementById('otp-' + (index + 1)).focus();
    }
};

function otpBack(e, index) {
    if (e.key === 'Backspace' && !document.getElementById('otp-' + index).value && index > 0) {
        document.getElementById('otp-' + (index - 1)).focus();
    }
};

async function verifyOtp() {
    let entered = '';
    for (let i = 0; i < 6; i++) {
        entered += document.getElementById('otp-' + i).value;
    }

    if (entered.length < 6) {
        alert('Please enter the complete 6-digit OTP.');
        return;
    }

    if (entered !== currentOtp) {
        alert('Incorrect OTP. Please try again.');
        return;
    }

    const btn = document.getElementById('verify-otp-btn');
    btn.disabled = true;
    btn.textContent = 'Creating profile...';

    const { error } = await supabaseClient
        .from('profiles')
        .insert([{
            phone: pendingUser.phone
        }]);

    if (error) {
        console.error('Profile creation error:', error);
        alert('Registration failed: ' + error.message);
        btn.disabled = false;
        btn.textContent = 'Verify & Register';
        return;
    }

    saveUser(pendingUser);
    goToStep(3);
};

function finishRegistration() {
    document.getElementById('reg-overlay').classList.add('hidden');
    updateUserChip();
};

function logout() {
    localStorage.removeItem('aquamap_user');
    location.reload();
};

function updateUserChip() {
    const user = getUser();
    const chip = document.getElementById('user-chip');
    if (user && chip) {
        chip.classList.remove('hidden');
        document.getElementById('u-name').textContent   = user.phone;
        document.getElementById('u-avatar').textContent = '📱';
    }
}

function initRegistration() {
    const user = getUser();
    if (user) {
        // Already registered — skip overlay
        document.getElementById('reg-overlay').classList.add('hidden');
        updateUserChip();
    }
    // If no user, overlay stays visible (default in HTML)
}


// =============================================
// UI HELPERS
// =============================================

function showMessage(message, type) {
    const box  = document.getElementById('message-box');
    const text = document.getElementById('message-text');
    if (!box || !text) return;
    text.innerHTML = message.replace(/\n/g, '<br>');
    text.style.color = (type === 'success') ? '#4ade80' : '#f87171';
    box.classList.remove('hidden');
}

function showTicketPopup(ticketId) {
    document.getElementById('ticket-id-display').textContent = ticketId;
    document.getElementById('copy-confirm').classList.add('hidden');
    document.getElementById('ticket-popup').classList.remove('hidden');
}

function copyTicketId() {
    const ticketId = document.getElementById('ticket-id-display').textContent;
    navigator.clipboard.writeText(ticketId).then(() => {
        const confirm = document.getElementById('copy-confirm');
        confirm.classList.remove('hidden');
        setTimeout(() => confirm.classList.add('hidden'), 2000);
    }).catch(() => {
        // Fallback for older browsers
        const el = document.createElement('textarea');
        el.value = ticketId;
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        const confirm = document.getElementById('copy-confirm');
        confirm.classList.remove('hidden');
        setTimeout(() => confirm.classList.add('hidden'), 2000);
    });
}

function closeTicketPopup() {
    document.getElementById('ticket-popup').classList.add('hidden');
}

function selectSev(val) {
    selectedSeverity = val;
    const btns = document.querySelectorAll('.sev-btn');
    btns.forEach((btn, index) => {
        btn.classList.toggle('selected', index === val - 1);
    });
};

function handleTopicChange() {
    const selector    = document.getElementById('topic-selector');
    const aquaMapView = document.getElementById('aquamap-view');
    const standardView= document.getElementById('standard-view');
    const generalFields = document.getElementById('general-fields');

    if (aquaMapView)    aquaMapView.classList.add('hidden');
    if (standardView)   standardView.classList.add('hidden');
    if (generalFields)  generalFields.classList.add('hidden');

    if (!selector || selector.value === '') return;

    if (selector.value === 'Water Logging') {
        if (aquaMapView)   aquaMapView.classList.remove('hidden');
        if (generalFields) generalFields.classList.remove('hidden');
        setTimeout(() => {
            if (!map) initMap();
            map.invalidateSize();
        }, 200);
    } else {
        if (standardView)  standardView.classList.remove('hidden');
        if (generalFields) generalFields.classList.remove('hidden');
    }
}


// =============================================
// MAP & LOCATION LOGIC
// =============================================

function initMap() {
    const mapContainer = document.getElementById('map-container');
    if (!mapContainer || map) return;

    map = L.map('map-container').setView([28.6139, 77.2090], 12);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap'
    }).addTo(map);

    map.on('click', async (e) => {
        const { lat, lng } = e.latlng;
        placeMarker(e.latlng);
        document.getElementById('latitude').value  = lat.toFixed(5);
        document.getElementById('longitude').value = lng.toFixed(5);
        const address = await reverseGeocode(lat, lng);
        const locInput = document.getElementById('location-name-map');
        if (locInput) locInput.value = address.split(',').slice(0, 2).join(',');
    });
}

function placeMarker(latlng) {
    selectedLat = latlng.lat;
    selectedLng = latlng.lng;
    if (!marker) {
        marker = L.marker(latlng, { draggable: true }).addTo(map);
    } else {
        marker.setLatLng(latlng);
    }
}

async function reverseGeocode(lat, lng) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        const data = await response.json();
        return data?.display_name || 'Location Selected';
    } catch {
        return 'Address unavailable';
    }
}


// =============================================
// FORM SUBMISSION
// =============================================

function generateTicketId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let ticket = '';
    for (let i = 0; i < 6; i++) {
        ticket += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return ticket;
}

document.getElementById('uploadForm').addEventListener('submit', async function(e) {
    e.preventDefault();

    const user  = getUser();
    const topic = document.getElementById('topic-selector').value;
    const isAquaMap = topic === 'Water Logging';

    if (!topic) {
        showMessage('Please select a service topic.', 'error');
        return;
    }

    const submitButton = document.getElementById('submit-button');
    submitButton.textContent = 'Processing...';
    submitButton.disabled = true;

    try {
        const targetTable = isAquaMap ? 'reports' : 'problems';
        const ticketId = generateTicketId();

        const payload = {
            ticket_id:     ticketId,
            description:   isAquaMap
                ? 'Water Logging Report'
                : document.getElementById('problem-description').value.trim(),
            lat:           selectedLat ? parseFloat(selectedLat) : null,
            lng:           selectedLng ? parseFloat(selectedLng) : null,
            location_name: isAquaMap
                ? document.getElementById('location-name-map').value
                : document.getElementById('location-status').value,
            reported_by:   user ? user.phone : 'Guest User'
        };

        if (isAquaMap) {
            payload.severity = parseInt(selectedSeverity);
        } else {
            payload.topic = topic;
        }

        const { error } = await supabaseClient
            .from(targetTable)
            .insert([payload]);

        if (error) throw error;

        showTicketPopup(ticketId);
        document.getElementById('uploadForm').reset();

        selectedLat = null;
        selectedLng = null;
        if (marker) marker.remove();
        marker = null;
        handleTopicChange();

    } catch (error) {
        console.error('Supabase Error:', error);
        showMessage(`Database Error: ${error.message}`, 'error');
    } finally {
        submitButton.textContent = 'Submit Report';
        submitButton.disabled = false;
    }
});


// =============================================
// INITIALISATION
// =============================================

document.addEventListener('DOMContentLoaded', () => {
    // Boot registration check
    initRegistration();

    // Topic selector
    const topicSelector = document.getElementById('topic-selector');
    if (topicSelector) {
        topicSelector.addEventListener('change', handleTopicChange);
        handleTopicChange();
    }
});