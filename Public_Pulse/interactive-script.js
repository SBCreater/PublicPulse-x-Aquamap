document.addEventListener('DOMContentLoaded', () => {
    const stepCards = document.querySelectorAll('.step-card');
    const primaryColor = '#3b82f6'; // Bright blue for hover
    const defaultColor = '#1e3a8a'; // Deep blue for normal state

    // Add event listeners for interactivity (changing icon color on hover)
    stepCards.forEach(card => {
        const icon = card.querySelector('.icon-primary');

        // On Mouse Enter (Hover)
        card.addEventListener('mouseenter', () => {
            if (icon) {
                icon.style.color = primaryColor;
            }
        });

        // On Mouse Leave (Un-Hover)
        card.addEventListener('mouseleave', () => {
            if (icon) {
                icon.style.color = defaultColor;
            }
        });

        // Console log for demonstration
        card.addEventListener('click', () => {
            console.log(`Step ${card.dataset.step} clicked!`);
        });
    });
});