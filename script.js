// ======================================
// Shared Includes
// ======================================

async function loadComponent(id, file) {

    const element = document.getElementById(id);

    if (!element) return;

    try {

        const response = await fetch(file);

        if (!response.ok) {
            throw new Error(`Failed to load ${file}`);
        }

        const html = await response.text();

        element.innerHTML = html;

    } catch (error) {

        console.error(error);

    }

}


// ======================================
// Missing images
// ======================================
// Gallery images that fail to load are taken out of the page
// (only in the browser, the HTML is unchanged) so visitors
// don't see broken-image icons.

function dropBrokenImage(img) {
    if (img && img.closest('.project-gallery')) {
        img.remove();
    }
}

document.addEventListener('error', (e) => {
    if (e.target instanceof HTMLImageElement) {
        dropBrokenImage(e.target);
    }
}, true);


const reduceMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;


// ======================================
// Main Initialization
// ======================================

document.addEventListener('DOMContentLoaded', async () => {

    // Load shared components

    await Promise.all([

        loadComponent("header", "/includes/header.html"),
        loadComponent("navbar", "/includes/nav.html"),
        loadComponent("footer", "/includes/footer.html"),
        loadComponent("lightbox-container", "/includes/lightbox.html")

    ]);


    // ======================================
    // Current page in the navigation
    // ======================================

    const currentPage =
        location.pathname.split('/').pop() || 'index.html';

    document.querySelectorAll('.siteNav a, .navDropdown a').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.setAttribute('aria-current', 'page');
        }
    });

    // ======================================
    // Theme switch (System / Light / Dark)
    // ======================================

    const THEME_KEY = 'cauygibson.theme';
    const themeButtons = document.querySelectorAll('[data-theme-choice]');

    const markTheme = (choice) => {
        themeButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(button.dataset.themeChoice === choice));
        });
    };

    let savedTheme = null;
    try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) { }
    markTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'system');

    themeButtons.forEach(button => {
        button.addEventListener('click', () => {
            const choice = button.dataset.themeChoice;

            if (choice === 'system') {
                delete document.documentElement.dataset.theme;
            } else {
                document.documentElement.dataset.theme = choice;
            }

            try {
                if (choice === 'system') localStorage.removeItem(THEME_KEY);
                else localStorage.setItem(THEME_KEY, choice);
            } catch (e) { }

            markTheme(choice);
        });
    });

    const year = document.getElementById('copyright-year');

    if (year) {
        year.textContent = new Date().getFullYear();
    }


    // ======================================
    // Expandable Cards
    // ======================================

    document.querySelectorAll('.expandable-card').forEach(card => {

        card.addEventListener('click', (e) => {

            if (
                e.target.tagName === 'IMG' ||
                e.target.closest('.project-gallery')
            ) {
                return;
            }

            card.classList.toggle('expanded');

        });

    });


    // ======================================
    // Infinite auto-scroll
    // ======================================
    // Galleries sit inside collapsed cards, so each one is set up
    // the first time its card is opened and its images have loaded.

    const galleries = document.querySelectorAll('.project-gallery');

    galleries.forEach(gallery => {

        gallery.querySelectorAll('img').forEach(img => {
            img.tabIndex = 0;

            if (img.complete && img.naturalWidth === 0 && img.getAttribute('loading') !== 'lazy') {
                dropBrokenImage(img);
            }
        });

        let isDown = false;
        let isPausedByDrag = false; // Tracks the 3-second delay state
        let scrollTimeout;          // Holds the timer ID
        let startX;
        let scrollLeft;
        let started = false;

        const waitForImages = () => Promise.all(
            Array.from(gallery.querySelectorAll('img')).map(img =>
                img.complete
                    ? Promise.resolve()
                    : new Promise(resolve => {
                        img.addEventListener('load', resolve, { once: true });
                        img.addEventListener('error', resolve, { once: true });
                    })
            )
        );

        const startLoop = async () => {
            if (started || reduceMotion) return;
            started = true;

            await waitForImages();

            const shouldLoop = gallery.scrollWidth > gallery.clientWidth;
            if (!shouldLoop) return;

            gallery.classList.add("scrolling");

            const originals = Array.from(gallery.children);
            originals.forEach(img => {
                const clone = img.cloneNode(true);
                clone.tabIndex = -1;
                clone.setAttribute('aria-hidden', 'true');
                clone.loading = 'eager';
                gallery.appendChild(clone);
            });

            setInterval(() => {
                // Skip while hidden, hovered, dragged, or in the 3-second pause after a drag
                if (gallery.offsetParent === null) return;
                if (gallery.matches(':hover') || isDown || isPausedByDrag) return;

                gallery.scrollLeft += 1;

                if (gallery.scrollLeft >= gallery.scrollWidth / 2) {
                    gallery.scrollLeft = 0;
                }
            }, 30);
        };

        const card = gallery.closest('details');

        if (card) {
            card.addEventListener('toggle', () => {
                if (card.open) startLoop();
            });

            if (card.open) startLoop();
        } else {
            startLoop();
        }

        // Helper function to handle the 3-second pause after drag ends
        const startPauseTimer = () => {
            if (!isDown) return; // Only trigger if they were actually dragging
            isDown = false;
            isPausedByDrag = true;
            gallery.classList.remove('active');

            // Clear any old, overlapping timers
            clearTimeout(scrollTimeout);

            // Wait 3000 milliseconds (3 seconds) before resuming
            scrollTimeout = setTimeout(() => {
                isPausedByDrag = false;
            }, 3000);
        };

        gallery.addEventListener('mousedown', (e) => {
            isDown = true;
            isPausedByDrag = false; // Reset pause if they click back down quickly
            clearTimeout(scrollTimeout);
            gallery.classList.add('active');
            startX = e.pageX - gallery.offsetLeft;
            scrollLeft = gallery.scrollLeft;
        });

        // Trigger the 3-second pause when user releases or leaves the gallery boundary
        gallery.addEventListener('mouseleave', startPauseTimer);
        gallery.addEventListener('mouseup', startPauseTimer);

        gallery.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - gallery.offsetLeft;
            const walk = (x - startX) * 2;
            gallery.scrollLeft = scrollLeft - walk;
        });
    });


    // ======================================
    // Lightbox Viewer
    // ======================================

    const lightbox =
        document.getElementById('lightbox');

    if (!lightbox) return;

    const lightboxImg =
        document.getElementById('lightbox-img');

    const closeBtn =
        lightbox.querySelector('.lightbox-close');

    const nextBtn =
        lightbox.querySelector('.lightbox-next');

    const prevBtn =
        lightbox.querySelector('.lightbox-prev');

    let currentGallery = [];
    let currentIndex = 0;
    let lastFocused = null;

    const show = () => {
        const img = currentGallery[currentIndex];
        lightboxImg.src = img.src;
        lightboxImg.alt = img.alt;
    };

    const open = (img) => {

        const gallery =
            img.closest('.project-gallery');

        // Ignore the copies made for the endless scroll
        currentGallery =
            Array.from(
                gallery.querySelectorAll('img:not([aria-hidden="true"])')
            );

        const original =
            currentGallery.find(item => item.src === img.src) || img;

        currentIndex =
            Math.max(0, currentGallery.indexOf(original));

        lastFocused = document.activeElement;
        show();
        lightbox.classList.add('active');
        closeBtn?.focus();
    };

    const close = () => {
        lightbox.classList.remove('active');
        lastFocused?.focus?.();
    };

    const step = (delta) => {
        if (!currentGallery.length) return;
        currentIndex =
            (currentIndex + delta + currentGallery.length) % currentGallery.length;
        show();
    };


    // Open image (click, or Enter/Space when focused)

    document.addEventListener('click', (e) => {

        const img = e.target.closest('.project-gallery img');

        if (img) open(img);

    });

    document.addEventListener('keydown', (e) => {

        const img = e.target.closest?.('.project-gallery img');

        if (img && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            open(img);
        }

    });

    closeBtn?.addEventListener('click', close);
    nextBtn?.addEventListener('click', () => step(1));
    prevBtn?.addEventListener('click', () => step(-1));


    // Click outside

    lightbox.addEventListener('click', (e) => {

        if (e.target === lightbox) close();

    });


    // Keyboard support

    document.addEventListener('keydown', (e) => {

        if (!lightbox.classList.contains('active')) return;

        if (e.key === 'Escape') close();

        if (e.key === 'ArrowRight') step(1);

        if (e.key === 'ArrowLeft') step(-1);

    });

});
