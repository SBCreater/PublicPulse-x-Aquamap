document.addEventListener('DOMContentLoaded', function() {
    
    // 1. Slideshow Logic
    let currentSlide = 0;
    const slides = document.querySelectorAll('.slide');
    const slideCount = slides.length;

    if (slideCount > 0) {
        setInterval(function() {
            slides[currentSlide].classList.remove('active');
            currentSlide = (currentSlide + 1) % slideCount;
            slides[currentSlide].classList.add('active');
        }, 5000);
    }

    // 2. Tile Click Logic
    const tiles = document.querySelectorAll('.stat-tile');
    
    tiles.forEach(tile => {
        tile.addEventListener('click', function() {
            // Only trigger if tile is NOT disabled
            if (!this.classList.contains('disabled')) {
                const category = this.querySelector('h3').innerText;
                
                // Visual feedback for click
                this.style.transform = 'scale(0.96)';
                this.style.borderColor = 'var(--color-success)';
                
                console.log(`Navigating to: ${category}`);

                setTimeout(() => {
                    window.location.href = `problem.html?category=${encodeURIComponent(category)}`;
                }, 200);
            }
        });
    });
});