// Google Translate Setup
function googleTranslateElementInit() {
  new google.translate.TranslateElement(
    {
      pageLanguage: 'en',
      includedLanguages: 'en,hi,fr,de,es,ar,zh-CN',
      layout: google.translate.TranslateElement.InlineLayout.HORIZONTAL,
    },
    'google_translate_element'
  );
}

// Form Toggle & Login Logic
document.addEventListener("DOMContentLoaded", () => {
  // --- Form Toggle Elements ---
  const showForgot = document.getElementById("show-forgot");
  const backToLogin = document.getElementById("back-to-login");
  const loginFormContainer = document.getElementById("login-form");
  const forgotFormContainer = document.getElementById("forgot-form");

  // --- Form Toggle Logic ---
  if (showForgot && backToLogin && loginFormContainer && forgotFormContainer) {
    showForgot.addEventListener("click", (e) => {
      e.preventDefault();
      loginFormContainer.classList.add("hidden");
      forgotFormContainer.classList.remove("hidden");
    });

    backToLogin.addEventListener("click", (e) => {
      e.preventDefault();
      forgotFormContainer.classList.add("hidden");
      loginFormContainer.classList.remove("hidden");
    });
  }

  // --- NEW: Login Form Submission Logic ---
  const loginForm = document.querySelector("#login-form form");
  
  // *** IMPORTANT ***
  // For messages to appear, add this to your login.html file, right before the "Login" button:
  // <p id="login-message" class="text-center text-sm text-red-600 h-4 mb-4"></p>
  const messageEl = document.getElementById("login-message");

  // Helper function to show messages
  const showMessage = (message, isError = true) => {
    if (messageEl) {
      messageEl.textContent = message;
      messageEl.style.color = isError ? "#ef4444" : "#22c55e"; // red / green
    }
  };

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault(); // Stop the form from reloading the page

      // 1. Get form data
      const emailInput = document.getElementById("username"); // This is the input with id="username"
      const passwordInput = document.getElementById("password");
      
      // NOTE: Your backend /api/auth/login endpoint expects 'email'.
      // We are sending the content of the 'username' field as the 'email' property.
      const email = emailInput.value;
      const password = passwordInput.value;

      // 2. Get UI elements
      const submitButton = loginForm.querySelector("button[type='submit']");
      
      // 3. Set loading state
      submitButton.disabled = true;
      submitButton.textContent = "Logging in...";
      showMessage("", false); // Clear previous errors

      try {
        // 4. Send data to the backend
        const response = await fetch('http://localhost:5000/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email, // Sending the value from #username as 'email'
            password: password
          })
        });
        
        const data = await response.json();

        if (response.ok) {
          // 5. Handle SUCCESS
          showMessage("Login successful! Redirecting...", false);
          
          // Store user info in localStorage
          localStorage.setItem('publicPulseUser', JSON.stringify({
            userId: data.userId,
            email: data.email,
            username: data.username
          }));
          
          // Redirect to main page after a short delay
          setTimeout(() => {
            // Change 'index.html' to your main app page if it's different
            window.location.href = 'index.html'; 
          }, 1500);

        } else {
          // 6. Handle FAILED login (e.g., wrong password)
          showMessage(data.message || "Login failed. Please try again.");
          submitButton.disabled = false;
          submitButton.textContent = "Login";
        }

      } catch (error) {
        // 7. Handle NETWORK error (e.g., server is down)
        console.error("Login fetch error:", error);
        showMessage("Could not connect to server. Please try again later.");
        submitButton.disabled = false;
        submitButton.textContent = "Login";
      }
    });
  }
});
