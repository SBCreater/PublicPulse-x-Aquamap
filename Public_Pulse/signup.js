document.addEventListener("DOMContentLoaded", () => {
    const signupForm = document.querySelector("#signup-form");
    const messageEl = document.querySelector("#message"); // Assumes you have an element with id="message" for feedback

    if (signupForm) {
        signupForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            
            // Find the submit button within the form
            const submitButton = signupForm.querySelector("button[type='submit']");

            // Get values from all form fields
            const username = document.querySelector("#username").value;
            const email = document.querySelector("#email").value;
            const phone = document.querySelector("#phone").value; 
            const password = document.querySelector("#password").value;

            // --- Optional: Basic Validation ---
            if (phone.length !== 10 || !/^\d+$/.test(phone)) {
                messageEl.textContent = "Error: Phone number must be 10 digits.";
                messageEl.style.color = "red";
                return; // Stop the submission
            }
            
            if (password.length < 8) {
                 messageEl.textContent = "Error: Password must be at least 8 characters.";
                 messageEl.style.color = "red";
                 return; // Stop the submission
            }
            // ---------------------------------

            // Disable button and set loading message
            submitButton.disabled = true;
            messageEl.textContent = "Creating account...";
            messageEl.style.color = "gray";

            try {
                const response = await fetch('http://localhost:5000/api/auth/signup', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    // Send all fields in the body
                    body: JSON.stringify({ 
                        username, 
                        email, 
                        // *** CRITICAL CHANGE: Renamed 'phone' to 'phoneNumber' 
                        // to match the backend Mongoose schema ***
                        phoneNumber: phone, 
                        password 
                    })
                });

                const data = await response.json();

                if (response.ok) {
                    messageEl.textContent = "Success! User created. You can now login.";
                    messageEl.style.color = "green";
                    signupForm.reset(); // Clear the form on success
                } else {
                    // Use the specific error message from the server
                    messageEl.textContent = `Error: ${data.message || 'Signup failed'}`;
                    messageEl.style.color = "red";
                }

            } catch (error) {
                // Handle network errors (e.g., server is down)
                console.error("Fetch Error:", error);
                messageEl.textContent = "Error: Could not connect to server. Please try again later.";
                messageEl.style.color = "red";

            } finally {
                // Re-enable the button regardless of success or failure
                submitButton.disabled = false;
            }
        });
    }
});