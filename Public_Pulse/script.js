/**
 * Generates a unique, random alphanumeric string.
 * @param {number} length - The desired length of the code.
 * @returns {string} The generated alphanumeric code.
 */
function generateAlphanumericCode(length = 10) {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const charactersLength = characters.length;
    
    // Generate the random string
    for (let i = 0; i < length; i++) {
        result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    
    // To add a slightly higher chance of uniqueness, we can prepend a timestamp chunk
    // Note: For a true, guaranteed-unique ID in a production system, you would need
    // a server-side process and a database check. This is a front-end solution.
    const timeChunk = Date.now().toString(36).toUpperCase();
    
    // Combine to create the final code
    return timeChunk.substring(timeChunk.length - 4) + '-' + result.toUpperCase();
}

// Function to display the code on the page
function displayComplaintCode() {
    const codeElement = document.getElementById('complaintCode');
    if (codeElement) {
        // Generate a new code (e.g., 10 random characters)
        const newCode = generateAlphanumericCode(10); 
        
        // Update the HTML element
        codeElement.textContent = newCode;
        
        // Console log for demonstration
        console.log("New Complaint Code Generated:", newCode);
    }
}

// Run the function when the page loads
window.onload = displayComplaintCode;