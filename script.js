// ===============================
// GSAP SETUP
// ===============================

gsap.registerPlugin(ScrollTrigger);

// ===============================
// HERO ANIMATION
// ===============================

gsap.from(".navbar", {
    y: -100,
    opacity: 0,
    duration: 0.4,
    ease: "power4.out"
});

gsap.from(".trusted", {
    y: 50,
    opacity: 0,
    duration: 0.4,
    delay: 0.2
});

gsap.from(".hero h1", {
    y: 80,
    opacity: 0,
    duration: 0.5,
    delay: 0.15,
    ease: "power4.out"
});

gsap.from(".hero p", {
    y: 60,
    opacity: 0,
    duration: 0.4,
    delay: 0.15
});

gsap.from(".hero-buttons", {
    y: 60,
    opacity: 0,
    duration: 0.5,
    delay: 0.17
});

gsap.from(".hero-image", {
    scale: 0.8,
    opacity: 0,
    duration: 0.5,
    delay: 0.14,
    ease: "power4.out"
});
document.querySelectorAll('.call-btn').forEach(btn => {

    btn.addEventListener('click', () => {

        gsap.fromTo(btn,
            {
                scale: 1
            },
            {
                scale: 1.15,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            });

    });

});
// ===============================
// SCROLL REVEAL
// ===============================

gsap.utils.toArray(".section-title").forEach((title) => {

    gsap.from(title, {
        scrollTrigger: {
            trigger: title,
            start: "top 80%"
        },

        y: 60,
        opacity: 0,
        duration: 0.4
    });

});

// ===============================
// STATS CARDS
// ===============================

gsap.utils.toArray(".stat-card").forEach((card, index) => {

    gsap.from(card, {

        scrollTrigger: {
            trigger: card,
            start: "top 85%"
        },

        y: 80,
        opacity: 0,
        duration: 0.4,
        delay: index * 0.15

    });

});

// ===============================
// VIDEO CARDS
// ===============================

// One controller for every video on the page:
// - the video most in view autoplays (muted by default)
// - the one it replaces fades out, then pauses
// - click a video to pause / resume it
// - the speaker button toggles sound for all videos
// - only one video ever plays at a time

(() => {

    const cards = [...document.querySelectorAll('.video-card, .podcast-card')]
        .filter(card => card.querySelector('video'));

    if (!cards.length) return;

    const FADE_OUT = 700;   // ms the outgoing video takes to fade
    const FADE_IN = 450;    // ms for sound / picture to come back
    const PLAY_AT = 0.6;    // share of the card that must be in view to autoplay
    const LEAVE_AT = 0.25;  // below this the playing video fades out

    const autoplayAllowed =
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let soundOn = false;
    let active = null;

    const MUTED_ICON =
        '<svg class="icon-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>';
    const SOUND_ICON =
        '<svg class="icon-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';

    const state = new Map();

    cards.forEach(card => {

        const video = card.querySelector('video');

        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.setAttribute('playsinline', '');
        if (!video.getAttribute('preload')) video.preload = 'metadata';

        const muteBtn = document.createElement('button');
        muteBtn.type = 'button';
        muteBtn.className = 'video-mute';
        muteBtn.setAttribute('aria-label', 'Unmute video');
        muteBtn.innerHTML = MUTED_ICON + SOUND_ICON;
        card.appendChild(muteBtn);

        state.set(card, {
            video,
            playBtn: card.querySelector('.play-btn, .podcast-play-btn'),
            muteBtn,
            score: 0,
            userPaused: false,
            fadeId: 0,
            fading: false
        });

    });

    // ---------- helpers ----------

    function animate(duration, step, done) {
        const start = performance.now();
        const id = {};
        function frame(now) {
            if (id.cancelled) return;
            const t = Math.min(1, (now - start) / duration);
            step(t);
            if (t < 1) requestAnimationFrame(frame);
            else if (done) done();
        }
        requestAnimationFrame(frame);
        return id;
    }

    function cancelFade(s) {
        if (s.anim) s.anim.cancelled = true;
        s.anim = null;
        s.fading = false;
    }

    function showPlayButton(s, show) {
        if (s.playBtn) s.playBtn.style.opacity = show ? '1' : '0';
    }

    function updateMuteButtons() {
        state.forEach(s => {
            s.muteBtn.classList.toggle('is-on', soundOn);
            s.muteBtn.setAttribute('aria-label', soundOn ? 'Mute video' : 'Unmute video');
        });
    }

    function start(card) {
        const s = state.get(card);
        cancelFade(s);

        const v = s.video;
        v.style.opacity = '1';
        v.muted = !soundOn;
        v.volume = soundOn ? 0 : 1;

        const p = v.play();
        if (p && p.catch) {
            p.catch(() => {
                // Browser blocked sound: fall back to muted playback.
                if (!v.muted) {
                    soundOn = false;
                    updateMuteButtons();
                    v.muted = true;
                    v.play().catch(() => showPlayButton(s, true));
                } else {
                    showPlayButton(s, true);
                }
            });
        }

        if (soundOn) {
            s.anim = animate(FADE_IN, t => { v.volume = t; }, () => { s.anim = null; });
        }
    }

    function fadeOut(card) {
        const s = state.get(card);
        const v = s.video;
        cancelFade(s);

        if (v.paused) {
            v.style.opacity = '1';
            return;
        }

        s.fading = true;
        const startVolume = v.volume;

        s.anim = animate(FADE_OUT, t => {
            v.style.opacity = String(1 - 0.7 * t);
            v.volume = startVolume * (1 - t);
        }, () => {
            v.pause();
            v.volume = 1;
            s.fading = false;
            s.anim = animate(FADE_IN, t => {
                v.style.opacity = String(0.3 + 0.7 * t);
            }, () => { s.anim = null; });
        });
    }

    function activate(card) {
        if (active && active !== card) fadeOut(active);
        active = card;
        start(card);
    }

    function distanceToCenter(card) {
        const r = card.getBoundingClientRect();
        const cx = r.left + r.width / 2 - window.innerWidth / 2;
        const cy = r.top + r.height / 2 - window.innerHeight / 2;
        return Math.hypot(cx, cy);
    }

    // ---------- autoplay by visibility ----------

    function pick() {
        if (!autoplayAllowed || document.hidden) return;

        if (active) {
            const a = state.get(active);

            // Paused by the user and still on screen: leave everything alone.
            if (a.userPaused && a.score >= LEAVE_AT) return;

            // Still the main video in view: keep it.
            if (!a.userPaused && a.score >= PLAY_AT) {
                if (a.video.paused && !a.fading) start(active);
                return;
            }
        }

        const candidates = cards.filter(card => {
            const s = state.get(card);
            return s.score >= PLAY_AT && !s.userPaused;
        });

        if (!candidates.length) {
            if (active && state.get(active).score < LEAVE_AT) {
                fadeOut(active);
                active = null;
            }
            return;
        }

        candidates.sort((a, b) => distanceToCenter(a) - distanceToCenter(b));
        if (candidates[0] !== active) activate(candidates[0]);
    }

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            const s = state.get(entry.target);
            const box = entry.boundingClientRect;
            const root = entry.rootBounds || { width: innerWidth, height: innerHeight };
            const seen = entry.intersectionRect.width * entry.intersectionRect.height;
            const full = Math.min(box.width * box.height, root.width * root.height) || 1;
            s.score = entry.isIntersecting ? seen / full : 0;

            // Scrolled away: forget that the user paused it.
            if (s.score < 0.05) s.userPaused = false;
        });
        pick();
    }, { threshold: Array.from({ length: 21 }, (_, i) => i / 20) });

    cards.forEach(card => observer.observe(card));

    // ---------- click to pause / resume ----------

    cards.forEach(card => {
        const s = state.get(card);

        card.addEventListener('click', e => {
            if (e.target.closest('.video-mute')) return;

            if (card === active && !s.video.paused && !s.fading) {
                s.userPaused = true;
                s.video.pause();
                return;
            }

            s.userPaused = false;
            if (card === active) start(card);
            else activate(card);
        });

        s.muteBtn.addEventListener('click', e => {
            e.stopPropagation();
            soundOn = !soundOn;
            updateMuteButtons();

            state.forEach(other => {
                if (!other.fading) other.video.muted = !soundOn;
            });

            if (soundOn) {
                // Unmuting a video that isn't playing starts it.
                if (card !== active || s.video.paused) {
                    s.userPaused = false;
                    activate(card);
                } else {
                    s.video.volume = 1;
                }
            }
        });

        s.video.addEventListener('play', () => showPlayButton(s, false));
        s.video.addEventListener('pause', () => showPlayButton(s, true));
    });

    // ---------- never two at once ----------

    document.addEventListener('play', e => {
        if (!(e.target instanceof HTMLVideoElement)) return;
        state.forEach((s, card) => {
            if (s.video !== e.target && !s.video.paused && !s.fading) {
                fadeOut(card);
            }
        });
    }, true);

    // Pause when the tab is hidden, pick up again when it comes back.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            state.forEach(s => { cancelFade(s); s.video.pause(); s.video.style.opacity = '1'; });
        } else {
            pick();
        }
    });

})();



// ===============================
// PODCAST CARDS
// ===============================
document.querySelectorAll(".podcast-card").forEach(card => {

    card.addEventListener("mousemove", e => {

        const rect = card.getBoundingClientRect();

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        card.style.transform = `
            perspective(1000px)
            rotateX(${(y - rect.height / 2) / 30}deg)
            rotateY(${-(x - rect.width / 2) / 30}deg)
            translateY(-8px)
        `;

    });

    card.addEventListener("mouseleave", () => {

        card.style.transform =
            "perspective(1000px) rotateX(0deg) rotateY(0deg)";

    });

});
// ===============================
// FEEDBACK CARDS
// ===============================

gsap.utils.toArray(".feedback-card").forEach((card, index) => {

    gsap.from(card, {

        scrollTrigger: {
            trigger: card,
            start: "top 85%"
        },

        scale: 0.8,
        opacity: 0,
        duration: 0.4,
        delay: index * 0.15

    });

});

// ===============================
// RESULT CARDS
// ===============================

gsap.utils.toArray(".result-card").forEach((card, index) => {

    gsap.from(card, {

        scrollTrigger: {
            trigger: card,
            start: "top 85%"
        },

        y: 80,
        opacity: 0,
        duration: 0.4,
        delay: index * 0.15

    });

});

// ===============================
// CTA SECTION
// ===============================

gsap.from(".cta-box", {

    scrollTrigger: {
        trigger: ".cta-box",
        start: "top 80%"
    },

    scale: 0.9,
    opacity: 0,
    duration: 0.5

});
document.querySelectorAll('.email-btn').forEach(btn => {

    btn.addEventListener('click', () => {

        gsap.fromTo(btn,
            {
                scale: 1
            },
            {
                scale: 1.15,
                duration: 0.2,
                yoyo: true,
                repeat: 1
            });

    });

});
// ===============================
// COUNTER ANIMATION
// ===============================

const counters = document.querySelectorAll(".stat-card h2");

counters.forEach(counter => {

    const text = counter.innerText;

    const value = parseInt(text);

    if (isNaN(value)) return;

    gsap.fromTo(counter,

        {
            innerText: 0
        },

        {
            innerText: value,

            duration: 0.4,

            ease: "power2.out",

            snap: {
                innerText: 1
            },

            scrollTrigger: {
                trigger: counter,
                start: "top 85%"
            },

            onUpdate: function () {

                counter.innerText =
                    Math.ceil(counter.innerText) + "+";

            }

        }

    );

});

// ===============================
// PARALLAX HERO IMAGE
// ===============================

gsap.to(".hero-image", {

    y: -60,

    scrollTrigger: {
        trigger: ".hero",
        start: "top top",
        end: "bottom top",
        scrub: true
    }

});

// ===============================
// NAVBAR BACKGROUND
// ===============================

window.addEventListener("scroll", () => {

    const navbar = document.querySelector(".navbar");

    if (window.scrollY > 50) {

        navbar.style.background =
            "rgba(10,10,10,0.85)";

        navbar.style.backdropFilter =
            "blur(25px)";

    } else {

        navbar.style.background =
            "rgba(255,255,255,0.05)";
    }

});

// ===============================
// SMOOTH ACTIVE LINKS
// ===============================

document.querySelectorAll('a[href^="#"]').forEach(link => {

    link.addEventListener("click", function (e) {

        e.preventDefault();

        const target =
            document.querySelector(
                this.getAttribute("href")
            );

        if (target) {

            target.scrollIntoView({

                behavior: "smooth"

            });

        }

    });

});

// ===============================
// HOVER EFFECTS
// ===============================

document.querySelectorAll(
    ".video-card, .stat-card, .result-card"
).forEach(card => {

    card.addEventListener("mousemove", e => {

        const rect =
            card.getBoundingClientRect();

        const x =
            e.clientX - rect.left;

        const y =
            e.clientY - rect.top;

        card.style.transform =
            `perspective(1000px)
             rotateX(${(y - rect.height / 2) / 30}deg)
             rotateY(${-(x - rect.width / 2) / 30}deg)
             translateY(-8px)`;

    });

    card.addEventListener("mouseleave", () => {

        card.style.transform =
            "perspective(1000px) rotateX(0deg) rotateY(0deg)";

    });

});

// ===============================
// PRELOADER (OPTIONAL)
// ===============================

window.addEventListener("load", () => {

    document.body.classList.add("loaded");

});

// ===============================
// CONSOLE BRANDING 😎
// ===============================

console.log(
    "%c Ambadas Studio",
    "font-size:24px;font-weight:bold;color:#ff7a18;"
);

console.log(
    "%c Video Editor & Motion Designer",
    "font-size:14px;color:white;"
);
