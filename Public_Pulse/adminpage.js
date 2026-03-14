// --- Main Function: Runs when the page is loaded ---
document.addEventListener('DOMContentLoaded', () => {

    // --- Global Variables (Restored) ---
    const navButtons = document.querySelectorAll('.nav-btn');
    const pageTitle = document.getElementById('pageTitle');
    const pageSubtitle = document.getElementById('pageSubtitle');
    const ticketsPage = document.getElementById('ticketsPage');
    const placeholder = document.getElementById('placeholder');
    const globalSearch = document.getElementById('globalSearch');
    const statusFilter = document.getElementById('statusFilter');
    const tableBody = document.getElementById('tableBody');
    const rowCount = document.getElementById('rowCount');
    const resetFilters = document.getElementById('resetFilters');
    const sortCols = document.querySelectorAll('.sort-col');
    
    let currentSort = { key: null, dir: 1 }; 

    
    // --- 1. Fetch Data from Database ---
    async function fetchTickets() {
        try {
            const response = await fetch('http://localhost:5000/api/problems');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            const problems = await response.json();
            renderTable(problems);
        } catch (error) {
            console.error("Failed to fetch tickets:", error);
            // *** FIX: Changed colspan to 7 ***
            tableBody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-red-500">Failed to load data from server.</td></tr>`;
        }
    }

    // --- 2. Render Table with Live Data ---
    function renderTable(problems) {
        tableBody.innerHTML = ''; // Clear the "Loading..." row

        if (problems.length === 0) {
            // *** FIX: Changed colspan to 7 ***
            tableBody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-gray-500">No tickets found.</td></tr>`;
            updateRowCount(0);
            return;
        }

        problems.forEach(problem => {
            const id = problem.ticketId;
            const category = problem.topic;
            const description = problem.problemDescription;
            const address = problem.locationAddress || 'N/A';
            const progress = (problem.progress || 'Open').toLowerCase().replace(' ', '-');
            const mediaUrl = problem.mediaUrl; 
            const created = new Date(problem.createdAt).toLocaleDateString('en-CA');
            
            const tr = document.createElement('tr');
            
            // Add data-attributes
            tr.dataset.id = id;
            tr.dataset.category = category;
            tr.dataset.description = description;
            tr.dataset.address = address;
            tr.dataset.progress = progress;
            tr.dataset.created = created;
            // 'updated' dataset no longer needed
            
            // Handle Media Cell
            let mediaContent = 'N/A';
            if (mediaUrl) {
                if (mediaUrl.match(/\.(jpeg|jpg|gif|png|webp)$/i)) {
                    mediaContent = `<a href="${mediaUrl}" target="_blank" rel="noopener noreferrer"><img src="${mediaUrl}" alt="Photo" class="w-10 h-10 object-cover rounded-md cursor-pointer" /></a>`;
                } else {
                    mediaContent = `<a href="${mediaUrl}" target="_blank" rel="noopener noreferrer" class="text-indigo-600 hover:underline">View File</a>`;
                }
            }

            // Create the Progress Dropdown
            const progressDropdown = `
                <select class="progress-dropdown ${progress}" data-ticket-id="${id}" onchange="updateTicketProgress(event)">
                    <option value="Open" ${progress === 'open' ? 'selected' : ''}>Open</option>
                    <option value="In Progress" ${progress === 'in-progress' ? 'selected' : ''}>In Progress</option>
                    <option value="Closed" ${progress === 'closed' ? 'selected' : ''}>Closed</option>
                </select>
            `;

            // --- *** FIX: Removed 'Updated At' and 'Actions' <td> *** ---
            tr.innerHTML = `
                <td class="p-3 text-sm font-medium">${id}</td>
                <td class="p-3 text-sm">${category}</td>
                <td class="p-3 text-sm truncate max-w-xs" title="${description}">${description}</td>
                <td class="p-3 text-sm truncate max-w-sm" title="${address}">${address}</td>
                <td class="p-3 text-sm">${progressDropdown}</td>
                <td class="p-3 text-sm">${mediaContent}</td> 
                <td class="p-3 text-sm">${created}</td>
            `;
            // --- *** END OF FIX *** ---
            
            tableBody.appendChild(tr);
        });
        
        applyFilters();
    }
    
    // --- 3. Function to Update Progress ---
    window.updateTicketProgress = async (event) => {
        const selectElement = event.target;
        const newProgress = selectElement.value;
        const ticketId = selectElement.dataset.ticketId;
        const row = selectElement.closest('tr');

        try {
            const response = await fetch(`http://localhost:5000/api/problems/${ticketId}/progress`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ progress: newProgress })
            });

            if (!response.ok) {
                throw new Error('Failed to update progress');
            }

            const updatedProblem = await response.json();
            
            const progressClass = updatedProblem.progress.toLowerCase().replace(' ', '-');
            row.dataset.progress = progressClass; 
            selectElement.className = `progress-dropdown ${progressClass}`; 
            
            // --- *** FIX: Removed code that updated the non-existent 'Updated At' cell *** ---
            // We just update the hidden data attribute for sorting
            const newDate = new Date(updatedProblem.updatedAt).toLocaleDateString('en-CA');
            row.dataset.updated = newDate; 
            
            applyFilters();

        } catch (error) {
            console.error('Error updating progress:', error);
            // Revert dropdown on failure
            const oldProgress = row.dataset.progress.replace('-', ' ');
            selectElement.value = oldProgress.charAt(0).toUpperCase() + oldProgress.slice(1);
        }
    };


    // --- 4. Sidebar Navigation ---
    navButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            navButtons.forEach(b => b.classList.remove('active', 'bg-indigo-50', 'border-l-4', 'border-indigo-600', 'font-medium'));
            btn.classList.add('active', 'bg-indigo-50', 'border-l-4', 'border-indigo-600', 'font-medium');

            const page = btn.dataset.page;
            if (page === 'tickets') {
                pageTitle.textContent = 'Tickets';
                pageSubtitle.textContent = 'Manage and respond to tickets';
                ticketsPage.classList.remove('hidden');
                placeholder.classList.add('hidden');
            } else {
                pageTitle.textContent = btn.textContent.trim();
                pageSubtitle.textContent = '';
                ticketsPage.classList.add('hidden');
                placeholder.classList.remove('hidden');
            }
        });
    });

    // --- 5. Filter & Search Logic ---
    function normalize(str) {
      return String(str || '').toLowerCase();
    }
    function updateRowCount(visibleRows) {
      rowCount.textContent = `Showing ${visibleRows} ticket${visibleRows === 1 ? '' : 's'}`;
    }
    function applyFilters() {
      const query = normalize(globalSearch.value.trim());
      const status = statusFilter.value; 
      const rows = Array.from(tableBody.querySelectorAll('tr'));
      let visible = 0;

      rows.forEach(tr => {
        if (tr.id === 'loading-row' || !tr.dataset.id) return;
        
        const id = normalize(tr.dataset.id);
        const category = normalize(tr.dataset.category);
        const description = normalize(tr.dataset.description);
        const address = normalize(tr.dataset.address);
        const progress = normalize(tr.dataset.progress);
        const created = normalize(tr.dataset.created);
        
        // --- *** FIX: Removed 'updated' from search logic *** ---
        const matchesSearch = query === '' || id.includes(query) || category.includes(query) || description.includes(query) || address.includes(query) || progress.includes(query) || created.includes(query);
        
        const matchesStatus = (status === 'all') || (status === 'open' && progress === 'open') || (status === 'in-progress' && progress === 'in-progress') || (status === 'closed' && progress === 'closed');

        if (matchesSearch && matchesStatus) {
          tr.style.display = '';
          visible++;
        } else {
          tr.style.display = 'none';
        }
      });
      updateRowCount(visible);
    }
    globalSearch.addEventListener('input', applyFilters);
    statusFilter.addEventListener('change', applyFilters);
    resetFilters.addEventListener('click', () => {
      globalSearch.value = '';
      statusFilter.value = 'all';
      applyFilters();
    });

    // --- 6. Sorting Logic ---
    function comparator(a, b, key) {
      const va = a.dataset[key] || '';
      const vb = b.dataset[key] || '';

      // We still sort by 'updated' even though it's not visible
      if (key === 'created' || key === 'updated') { 
        const da = new Date(va), db = new Date(vb);
        return da - db;
      }
      if (key === 'id') {
        const na = parseFloat(va) || 0;
        const nb = parseFloat(vb) || 0;
        return na - nb;
      }
      return va.localeCompare(vb, undefined, { numeric: true, sensitivity: 'base' });
    }
    
    function sortTable(key) {
      const rows = Array.from(tableBody.querySelectorAll('tr'));
      const visibleRows = rows.filter(r => r.style.display !== 'none');

      visibleRows.sort((r1, r2) => {
        const cmp = comparator(r1, r2, key);
        return currentSort.dir * cmp;
      });

      const hiddenRows = rows.filter(r => r.style.display === 'none');
      tableBody.innerHTML = '';
      visibleRows.forEach(r => tableBody.appendChild(r));
      hiddenRows.forEach(r => tableBody.appendChild(r));
    }
    
    sortCols.forEach(col => {
        col.addEventListener('click', () => {
            const key = col.dataset.key;
            if (!key) return; 

            if (currentSort.key === key) currentSort.dir *= -1;
            else { currentSort.key = key; currentSort.dir = 1; }

            document.querySelectorAll('.sort-indicator').forEach(el => el.textContent = '');
            const indicator = col.querySelector('.sort-indicator');
            if (indicator) {
                indicator.textContent = currentSort.dir === 1 ? '▲' : '▼';
            }

            sortTable(key);
        });
    });
    
    sortCols.forEach(col => {
        col.setAttribute('tabindex', '0');
        col.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                col.click();
            }
        });
    });

    // --- 7. Start Everything ---
    fetchTickets();

}); // End of DOMContentLoaded

