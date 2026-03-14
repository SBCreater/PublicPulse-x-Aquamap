// --- Supabase Configuration ---
const SUPABASE_URL = 'https://sndynnioudgvrsdihyij.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNuZHlubmlvdWRndnJzZGloeWlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMzNDA1MDAsImV4cCI6MjA4ODkxNjUwMH0.wLzvHZv5z8r1_FE4VIfRGfFKAH1_4LwT7rC_0aAUe-s';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Wait for the page to load
document.addEventListener('DOMContentLoaded', () => {

    const findForm           = document.getElementById('find-ticket-form');
    const submitButton       = document.getElementById('submit-button');
    const ticketIdInput      = document.getElementById('ticket-id-input');
    const resultsContainer   = document.getElementById('ticket-results-container');
    const resultsBox         = document.getElementById('ticket-results');
    const messageText        = document.getElementById('message-text');

    findForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const ticketId = ticketIdInput.value.trim().toUpperCase();
        if (!ticketId) return;

        // Loading state
        submitButton.textContent = 'Searching...';
        submitButton.disabled = true;
        messageText.textContent = '';
        resultsContainer.classList.add('hidden');

        try {
            // Search in 'problems' table first, then 'reports' if not found
            let record = null;
            let source = null;

            const { data: problemData, error: problemError } = await supabaseClient
                .from('problems')
                .select('*')
                .eq('ticket_id', ticketId)
                .single();

            if (problemData) {
                record = problemData;
                source = 'problems';
            } else {
                // Not in problems — try reports (AquaMap water logging)
                const { data: reportData, error: reportError } = await supabaseClient
                    .from('reports')
                    .select('*')
                    .eq('ticket_id', ticketId)
                    .single();

                if (reportData) {
                    record = reportData;
                    source = 'reports';
                }
            }

            if (!record) {
                throw new Error(`No complaint found with Ticket ID: ${ticketId}`);
            }

            displayResult(record, source);

        } catch (error) {
            console.error('Error fetching ticket:', error);
            messageText.style.color = '#f87171';
            messageText.textContent = error.message;
        } finally {
            submitButton.textContent = 'Find Ticket';
            submitButton.disabled = false;
        }
    });

    function displayResult(record, source) {
        resultsBox.innerHTML = '';
        resultsContainer.classList.remove('hidden');
        messageText.textContent = '';

        // Severity label helper (for AquaMap reports)
        const severityLabel = (val) => {
            if (val === 1) return '<span class="status-pill sev-minor">Minor</span>';
            if (val === 2) return '<span class="status-pill sev-moderate">Moderate</span>';
            if (val === 3) return '<span class="status-pill sev-severe">Severe</span>';
            return '—';
        };

        // Format date
        const createdAt = record.created_at
            ? new Date(record.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
            : 'N/A';

        resultsBox.innerHTML = `
            <div class="result-item">
                <strong>Ticket ID</strong>
                <span class="ticket-mono">${record.ticket_id}</span>
            </div>
            <div class="result-item">
                <strong>Type</strong>
                <span>${source === 'reports' ? '🌊 Water Logging (AquaMap)' : '📋 ' + (record.topic || 'Public Complaint')}</span>
            </div>
            ${record.status ? `
            <div class="result-item">
                <strong>Status</strong>
                <span class="status-pill">${record.status}</span>
            </div>` : ''}
            ${record.description ? `
            <div class="result-item">
                <strong>Description</strong>
                <p class="result-desc">${record.description}</p>
            </div>` : ''}
            ${record.location_name ? `
            <div class="result-item">
                <strong>Location</strong>
                <span>${record.location_name}</span>
            </div>` : ''}
            ${record.lat && record.lng ? `
            <div class="result-item">
                <strong>Coordinates</strong>
                <span>${parseFloat(record.lat).toFixed(5)}, ${parseFloat(record.lng).toFixed(5)}</span>
            </div>` : ''}
            ${record.severity ? `
            <div class="result-item">
                <strong>Severity</strong>
                ${severityLabel(record.severity)}
            </div>` : ''}
            <div class="result-item">
                <strong>Reported By</strong>
                <span>${record.reported_by || 'Anonymous'}</span>
            </div>
            <div class="result-item">
                <strong>Submitted On</strong>
                <span>${createdAt}</span>
            </div>
        `;
    }
});