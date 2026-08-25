/**
 * r/music Web Landing Page Interactive Logic
 * Balatro WebGL Shader & Interactive Music Player (Native SVGs)
 */

document.addEventListener('DOMContentLoaded', () => {
    // 2. INTERACTIVE MUSIC PLAYER DEMO
    initInteractivePlayer();

    // 3. SCROLL-REVEAL ANIMATIONS
    initRevealOnScroll();

    // 4. NAVBAR SCROLL STATE
    initNavScrollState();

    // 5. MOBILE MENU
    initMobileMenu();

    // 6. MODE SWITCHER SHOWCASE
    initModeSwitcher();
});

/**
 * Hamburger toggle for small screens. Any link tap inside the panel closes it; the button's
 * aria-expanded tracks the state for screen readers.
 */
function initMobileMenu() {
    const btn = document.getElementById('mobile-menu-btn');
    const menu = document.getElementById('mobile-menu');
    if (!btn || !menu) return;

    const setOpen = (open) => {
        menu.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', String(open));
    };

    btn.addEventListener('click', () => {
        setOpen(!menu.classList.contains('open'));
    });

    menu.querySelectorAll('.mobile-menu-link').forEach((link) => {
        link.addEventListener('click', () => setOpen(false));
    });

    // Close when resizing up to desktop
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 640) setOpen(false);
    });
}

/**
 * True when the user asked the OS to minimise animations. The page then holds still: no shader
 * loop, no marquees (CSS handles those), instant reveals.
 */
function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reveals [data-reveal] blocks with a soft rise as they enter the viewport. Each block is
 * observed once; after revealing, the observer lets go of it so scrolling stays cheap.
 */
function initRevealOnScroll() {
    const targets = document.querySelectorAll('[data-reveal]');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window) || prefersReducedMotion()) {
        // No observer available (or motion unwanted): show everything immediately.
        targets.forEach((el) => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );

    targets.forEach((el) => observer.observe(el));
}

/**
 * Gives the floating navbar a blurred backdrop + hairline border once the page is scrolled, so
 * it separates from content instead of floating over it invisibly.
 */
function initNavScrollState() {
    const nav = document.getElementById('site-nav');
    if (!nav) return;

    const update = () => {
        nav.classList.toggle('nav-scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
}

/**
 * Manages the interactive music player mockup interface.
 */
function initInteractivePlayer() {
    const playBtn = document.getElementById('demo-play-btn');
    const playIconContainer = document.getElementById('demo-play-icon-container');
    const timelineFill = document.getElementById('demo-timeline-fill');
    const timelineThumb = document.getElementById('demo-timeline-thumb');
    const timelineRail = document.getElementById('demo-timeline-rail');
    const timeCurr = document.getElementById('demo-time-curr');
    const timeTotal = document.getElementById('demo-time-total');
    const trackArt = document.getElementById('demo-art');
    const trackTitle = document.getElementById('demo-title');
    const trackArtist = document.getElementById('demo-artist');
    const prevBtn = document.getElementById('demo-prev');
    const nextBtn = document.getElementById('demo-next');

    if (!playBtn || !playIconContainer || !timelineFill || !timelineThumb || !timelineRail || !timeCurr || !timeTotal) return;

    // Track database playlists
    const playlist = [
        {
            title: "Midnight Whispers",
            artist: "Synthetix Network",
            art: "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?q=80&w=350&auto=format&fit=crop",
            duration: 150, // 2:30
        },
        {
            title: "Neon Horizons",
            artist: "Lofi Space Horizon",
            art: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?q=80&w=350&auto=format&fit=crop",
            duration: 195, // 3:15
        },
        {
            title: "Obsidian Dreams",
            artist: "Static Echo",
            art: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=350&auto=format&fit=crop",
            duration: 118, // 1:58
        }
    ];

    let currentTrackIdx = 0;
    let isPlaying = false;
    let elapsedSeconds = 45; // Start at 0:45 of track 0
    let playbackInterval = null;

    // Load track metadata helper
    function loadTrack(idx) {
        const track = playlist[idx];
        trackTitle.textContent = track.title;
        trackArtist.textContent = track.artist;
        trackArt.src = track.art;
        timeTotal.textContent = formatTime(track.duration);
        
        // Reset/update positions
        elapsedSeconds = 0;
        updateUI();
    }

    // Format seconds to M:SS helper
    function formatTime(sec) {
        const mins = Math.floor(sec / 60);
        const secs = Math.floor(sec % 60);
        return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }

    // Update progress bar and times
    function updateUI() {
        const track = playlist[currentTrackIdx];
        const progressPercentage = (elapsedSeconds / track.duration) * 100;
        
        timelineFill.style.width = `${progressPercentage}%`;
        timelineThumb.style.left = `${progressPercentage}%`;
        timeCurr.textContent = formatTime(elapsedSeconds);
    }

    // Toggle play state
    function togglePlay() {
        isPlaying = !isPlaying;
        if (isPlaying) {
            // Swap to pause SVG icon
            playIconContainer.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6 text-black"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
            `;
            // Add subtle scaling to play btn
            playBtn.classList.add('scale-102');
            
            playbackInterval = setInterval(() => {
                const track = playlist[currentTrackIdx];
                if (elapsedSeconds < track.duration) {
                    elapsedSeconds++;
                    updateUI();
                } else {
                    // Autoplay next track
                    handleNext();
                }
            }, 1000);
        } else {
            // Swap back to play SVG icon
            playIconContainer.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6 text-black ml-0.5"><polygon points="5 3 19 12 5 21 5 3"/></svg>
            `;
            playBtn.classList.remove('scale-102');
            clearInterval(playbackInterval);
        }
    }

    // Skip to next track
    function handleNext() {
        currentTrackIdx = (currentTrackIdx + 1) % playlist.length;
        loadTrack(currentTrackIdx);
        if (isPlaying) {
            // Keep playing
            clearInterval(playbackInterval);
            isPlaying = false;
            togglePlay();
        }
    }

    // Skip to previous track
    function handlePrev() {
        currentTrackIdx = (currentTrackIdx - 1 + playlist.length) % playlist.length;
        loadTrack(currentTrackIdx);
        if (isPlaying) {
            clearInterval(playbackInterval);
            isPlaying = false;
            togglePlay();
        }
    }

    // Event listeners
    playBtn.addEventListener('click', togglePlay);
    nextBtn.addEventListener('click', handleNext);
    prevBtn.addEventListener('click', handlePrev);

    // Interactive Scrubber logic (dragging / clicking on timeline rail)
    timelineRail.addEventListener('mousedown', (e) => {
        scrub(e);
        
        function onMouseMove(moveEvent) {
            scrub(moveEvent);
        }
        
        function onMouseUp() {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onMouseUp);
        }
        
        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onMouseUp);
    });

    function scrub(e) {
        const rect = timelineRail.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        let progress = clickX / rect.width;
        progress = Math.max(0, Math.min(1, progress)); // Clamp between 0f and 1f
        
        const track = playlist[currentTrackIdx];
        elapsedSeconds = Math.floor(progress * track.duration);
        updateUI();
    }

    // Initialize UI on first load
    updateUI();
}

/**
 * Switch screenshots rows based on mode selected (Normal Player vs Dum E Mode)
 */
function initModeSwitcher() {
    const modeButtons = document.querySelectorAll('.mode-btn');
    const shotsRows = document.querySelectorAll('.shots-row');
    
    if (!modeButtons.length || !shotsRows.length) return;
    
    modeButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            
            // Remove active class from all buttons and add to the clicked one
            modeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Show target row and hide other rows
            shotsRows.forEach(row => {
                if (row.id === targetId) {
                    row.classList.remove('d-none');
                    // Reveal elements inside the row immediately
                    row.querySelectorAll('[data-reveal]').forEach(el => {
                        el.classList.add('is-visible');
                    });
                } else {
                    row.classList.add('d-none');
                }
            });
        });
    });
}
