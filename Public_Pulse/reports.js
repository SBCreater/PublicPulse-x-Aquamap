// Wait for the page to be fully loaded before running our code
document.addEventListener("DOMContentLoaded", () => {
    fetchReportData();
});

// Main function to get data and build charts
async function fetchReportData() {
    const container = document.getElementById('reports-container');
    
    try {
        // 1. Fetch data from our new backend API
        const response = await fetch('http://localhost:5000/api/reports/monthly-by-category');
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        const data = await response.json();

        // Clear the "Loading..." message
        container.innerHTML = '';

        if (data.length === 0) {
            container.innerHTML = '<p>No report data found.</p>';
            return;
        }

        // 2. Loop through each month's data
        data.forEach((monthlyReport, index) => {
            const { year, month } = monthlyReport._id;
            const chartData = monthlyReport.chartData;

            // --- Create elements for this chart ---

            // Create a title (e.g., "Report for: 11 - 2025")
            const title = document.createElement('h2');
            title.textContent = `Report for: ${month} - ${year}`;

            // Create a canvas for Chart.js
            const canvas = document.createElement('canvas');
            // Each canvas needs a unique ID
            canvas.id = `pie-chart-${index}`;

            // Create a wrapper div to hold the title and chart
            const chartWrapper = document.createElement('div');
            chartWrapper.className = 'chart-container'; // For styling
            chartWrapper.appendChild(title);
            chartWrapper.appendChild(canvas);

            // Add the new chart to the page
            container.appendChild(chartWrapper);

            // --- 3. Prepare data and render the chart ---

            // Get the category names (e.g., "Roads", "Water Supply")
            const labels = chartData.map(item => item.category);
            // Get the counts for each category
            const counts = chartData.map(item => item.count);

            // Create the Pie Chart
            new Chart(canvas.getContext('2d'), {
                type: 'pie',
                data: {
                    labels: labels,
                    datasets: [{
                        label: '# of Problems',
                        data: counts,
                        backgroundColor: [ // Add more colors as needed
                            'rgba(255, 99, 132, 0.5)',
                            'rgba(54, 162, 235, 0.5)',
                            'rgba(255, 206, 86, 0.5)',
                            'rgba(75, 192, 192, 0.5)',
                            'rgba(153, 102, 255, 0.5)',
                            'rgba(255, 159, 64, 0.5)'
                        ],
                        borderColor: [
                            'rgba(255, 99, 132, 1)',
                            'rgba(54, 162, 235, 1)',
                            'rgba(255, 206, 86, 1)',
                            'rgba(75, 192, 192, 1)',
                            'rgba(153, 102, 255, 1)',
                            'rgba(255, 159, 64, 1)'
                        ],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                }
            });
        });

    } catch (error) {
        console.error('Error fetching report data:', error);
        container.innerHTML = '<p>Error loading reports. Please try again later.</p>';
    }
}