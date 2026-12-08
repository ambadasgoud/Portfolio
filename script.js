// =====================================================================
// AMBADAS STUDIO — living layer
// Motion that responds to load, scroll, cursor and hover.
// Everything decorative is skipped when the visitor prefers reduced motion.
// =====================================================================

gsap.registerPlugin(ScrollTrigger);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const EASE = "expo.out";

// ===============================
// WORD SPLITTING (for headline reveals)
// Wraps each word in a mask so it can slide up into view.
// ===============================

function splitWords(el) {
    const nodes = [...el.childNodes];
    el.textContent = "";

    nodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) {
            node.textContent.split(/(\s+)/).forEach(part => {
                if (!part) return;
                if (/^\s+$/.test(part)) {
                    el.appendChild(document.createTextNode(" "));
                } else {
                    el.appendChild(wrapWord(document.createTextNode(part)));
                }
            });
        } else {
            el.appendChild(wrapWord(node));
        }
    });

    return el.querySelectorAll(".wi");
}

function wrapWord(content) {
    const outer = document.createElement("span");
    const inner = document.createElement("span");
    outer.className = "w";
    inner.className = "wi";
    inner.appendChild(content);
    outer.appendChild(inner);
    return outer;
}

// ===============================
// HERO INTRO
// ===============================

if (!reduceMotion) {
    const intro = gsap.timeline({ defaults: { ease: EASE } });

    intro
        .from(".hero-title .line__inner", {
            yPercent: 115,
            rotate: 3,
            duration: 1.3,
            stagger: 0.12
        })
        .from(".trusted", { y: 20, opacity: 0, duration: 0.9 }, 0.15)
        .from(".hero p", { y: 30, opacity: 0, duration: 1 }, 0.45)
        // animate the wrapper: the buttons themselves are driven by the magnetic effect
        .from(".hero-buttons", { y: 30, opacity: 0, duration: 0.9 }, 0.55)
        .from(".hero-image", {
            clipPath: "inset(18% 18% 18% 18% round 40px)",
            scale: 1.08,
            opacity: 0,
            duration: 1.6
        }, 0.2);

    // Gentle breathing float on the portrait
    gsap.to(".hero-image img", {
        y: -14,
        duration: 3.2,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1
    });
}

// ===============================
// ROTATING HERO WORD
// "for Creators → YouTubers → Brands → ..."
// ===============================

(function rotateHeroWord() {
    const rotator = document.querySelector(".rotator");
    if (!rotator) return;

    const words = ["Creators", "YouTubers", "Founders", "Brands", "Podcasters"];
    let index = 0;
    let current = rotator.querySelector(".rotator__word");

    // Lock the box to the current word so the line doesn't jump
    rotator.style.width = current.offsetWidth + "px";

    if (reduceMotion) return;

    let busy = false;

    setInterval(() => {
        // Background tabs pause animations; don't queue up swaps meanwhile
        if (busy || document.hidden) return;
        busy = true;
        index = (index + 1) % words.length;

        const next = document.createElement("span");
        next.className = "rotator__word";
        next.textContent = words[index];
        next.style.position = "absolute";
        next.style.left = "0";
        next.style.top = "0";
        rotator.appendChild(next);

        const nextWidth = next.offsetWidth;
        const outgoing = current;

        gsap.timeline({
            onComplete: () => {
                outgoing.remove();
                next.style.position = "";
                current = next;
                busy = false;
            }
        })
            .to(outgoing, { yPercent: -110, rotate: -4, opacity: 0, duration: 0.7, ease: "expo.inOut" }, 0)
            .fromTo(next,
                { yPercent: 110, rotate: 4, opacity: 0 },
                { yPercent: 0, rotate: 0, opacity: 1, duration: 0.7, ease: "expo.inOut" }, 0)
            .to(rotator, { width: nextWidth, duration: 0.7, ease: "expo.inOut" }, 0);
    }, 2400);
})();

// ===============================
// SECTION HEADLINES — word-by-word reveal on scroll
// ===============================

document.querySelectorAll("h2.split, .footer-word").forEach(heading => {
    const words = splitWords(heading);
    if (reduceMotion) return;

    gsap.from(words, {
        yPercent: 110,
        rotate: 4,
        duration: 1.1,
        ease: EASE,
        stagger: 0.07,
        scrollTrigger: { trigger: heading, start: "top 85%" }
    });
});

if (!reduceMotion) {
    gsap.utils.toArray(".eyebrow").forEach(eyebrow => {
        gsap.from(eyebrow, {
            y: 16,
            opacity: 0,
            duration: 0.9,
            ease: EASE,
            scrollTrigger: { trigger: eyebrow, start: "top 88%" }
        });
    });
}

// ===============================
// CARD REVEALS — videos wipe in like a clip on a timeline
// ===============================

if (!reduceMotion) {
    const wipeIn = (selector) => {
        ScrollTrigger.batch(selector, {
            start: "top 88%",
            once: true,
            onEnter: batch => gsap.fromTo(batch,
                { clipPath: "inset(100% 0% 0% 0% round 30px)", y: 60 },
                {
                    clipPath: "inset(0% 0% 0% 0% round 30px)",
                    y: 0,
                    duration: 1.2,
                    ease: EASE,
                    stagger: 0.12,
                    clearProps: "clipPath"
                })
        });
    };

    wipeIn(".video-card");
    wipeIn(".podcast-card");

    ScrollTrigger.batch(".feedback-card, .result-card", {
        start: "top 88%",
        once: true,
        onEnter: batch => gsap.from(batch, {
            y: 70,
            rotate: (i) => (i % 2 ? 2 : -2),
            opacity: 0,
            duration: 1.1,
            ease: EASE,
            stagger: 0.1
        })
    });

    gsap.from(".cta-box", {
        scale: 0.92,
        opacity: 0,
        duration: 1.2,
        ease: EASE,
        scrollTrigger: { trigger: ".cta-box", start: "top 85%" }
    });

    // Portrait drifts up as the hero scrolls away
    gsap.to(".hero-image", {
        y: -80,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
    });
}

// ===============================
// MARQUEE — speeds up and skews with scroll velocity
// ===============================

(function marquee() {
    const rows = document.querySelectorAll(".marquee__row");
    if (!rows.length) return;

    const loops = [...rows].map(row => {
        const track = row.querySelector(".marquee__track");
        // Duplicate the content so the loop is seamless
        row.appendChild(track.cloneNode(true));
        const direction = Number(row.dataset.direction) || -1;

        if (reduceMotion) return null;

        return gsap.fromTo(row,
            { xPercent: direction < 0 ? 0 : -50 },
            { xPercent: direction < 0 ? -50 : 0, duration: 38, ease: "none", repeat: -1 });
    }).filter(Boolean);

    if (reduceMotion) return;

    const skewTo = gsap.quickTo(".marquee__track", "skewX", { duration: 0.5, ease: "power3" });

    ScrollTrigger.create({
        onUpdate: self => {
            const velocity = self.getVelocity();
            const boost = gsap.utils.clamp(1, 6, 1 + Math.abs(velocity) / 400);
            loops.forEach(loop => {
                gsap.to(loop, { timeScale: boost, duration: 0.2, overwrite: true });
                gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.2, ease: "power2.out" });
            });
            skewTo(gsap.utils.clamp(-12, 12, velocity / -150));
        }
    });
})();

// ===============================
// SCROLL TIMELINE BAR
// ===============================

gsap.to(".scroll-progress__bar", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.3 }
});

// ===============================
// CUSTOM CURSOR
// ===============================

if (finePointer && !reduceMotion) {
    document.body.classList.add("has-cursor");

    const cursor = document.querySelector(".cursor");
    const dot = document.querySelector(".cursor__dot");
    const ring = document.querySelector(".cursor__ring");

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3" });
    const ringX = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" });
    const ringY = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });

    window.addEventListener("pointermove", e => {
        dotX(e.clientX); dotY(e.clientY);
        ringX(e.clientX); ringY(e.clientY);
    });

    document.addEventListener("mouseleave", () => gsap.to(cursor, { opacity: 0, duration: 0.2 }));
    document.addEventListener("mouseenter", () => gsap.to(cursor, { opacity: 1, duration: 0.2 }));

    document.querySelectorAll(".video-card, .podcast-card").forEach(card => {
        card.addEventListener("mouseenter", () => cursor.classList.add("is-media"));
        card.addEventListener("mouseleave", () => cursor.classList.remove("is-media"));
    });

    document.querySelectorAll("a, .feedback-card, .result-card").forEach(el => {
        el.addEventListener("mouseenter", () => cursor.classList.add("is-link"));
        el.addEventListener("mouseleave", () => cursor.classList.remove("is-link"));
    });
}

// ===============================
// MAGNETIC BUTTONS
// ===============================

if (finePointer && !reduceMotion) {
    document.querySelectorAll(".email-btn, .call-btn").forEach(btn => {
        const xTo = gsap.quickTo(btn, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
        const yTo = gsap.quickTo(btn, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });

        btn.addEventListener("mousemove", e => {
            const r = btn.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * 0.35);
            yTo((e.clientY - (r.top + r.height / 2)) * 0.45);
        });

        btn.addEventListener("mouseleave", () => { xTo(0); yTo(0); });
    });
}

document.querySelectorAll(".email-btn, .call-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        gsap.fromTo(btn, { scale: 1 }, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1 });
    });
});

// ===============================
// HERO PORTRAIT — follows the mouse a little
// ===============================

if (finePointer && !reduceMotion) {
    const hero = document.querySelector(".hero");
    const img = document.querySelector(".hero-image");
    const rotY = gsap.quickTo(img, "rotationY", { duration: 1, ease: "power3" });
    const rotX = gsap.quickTo(img, "rotationX", { duration: 1, ease: "power3" });
    gsap.set(img, { transformPerspective: 1200 });

    hero.addEventListener("mousemove", e => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        rotY(nx * 10);
        rotX(ny * -8);
    });

    hero.addEventListener("mouseleave", () => { rotY(0); rotX(0); });
}

// ===============================
// VIDEO CARDS
// Hover = silent preview. Click = play with sound (only one at a time).
// ===============================

(function videoCards() {
    const cards = document.querySelectorAll(".video-card, .podcast-card");
    let active = null;

    const buttonOf = card => card.querySelector(".play-btn, .podcast-play-btn");

    cards.forEach(card => {
        const video = card.querySelector("video");
        const btn = buttonOf(card);
        if (!video || !btn) return;

        video.addEventListener("play", () => { btn.style.opacity = "0"; });
        video.addEventListener("pause", () => {
            btn.style.opacity = "1";
            card.classList.remove("is-previewing");
        });

        if (finePointer && !reduceMotion) {
            card.addEventListener("mouseenter", () => {
                if (card === active) return;
                video.muted = true;
                video.play().then(() => card.classList.add("is-previewing")).catch(() => { });
            });

            card.addEventListener("mouseleave", () => {
                if (card === active) return;
                video.pause();
            });
        }

        card.addEventListener("click", () => {
            if (card === active) {
                if (video.paused) video.play(); else video.pause();
                return;
            }

            if (active) {
                active.querySelector("video").pause();
                active.classList.remove("is-active");
            }

            active = card;
            card.classList.remove("is-previewing");
            card.classList.add("is-active");
            video.muted = false;
            video.play().catch(() => { });
        });
    });
})();

// ===============================
// CARD TILT
// ===============================

if (finePointer && !reduceMotion) {
    document.querySelectorAll(".video-card, .podcast-card, .result-card").forEach(card => {
        const rx = gsap.quickTo(card, "rotationX", { duration: 0.6, ease: "power3" });
        const ry = gsap.quickTo(card, "rotationY", { duration: 0.6, ease: "power3" });
        gsap.set(card, { transformPerspective: 1000 });

        card.addEventListener("mousemove", e => {
            const r = card.getBoundingClientRect();
            rx(((e.clientY - r.top) / r.height - 0.5) * -8);
            ry(((e.clientX - r.left) / r.width - 0.5) * 8);
        });

        card.addEventListener("mouseleave", () => { rx(0); ry(0); });
    });
}

// ===============================
// SMOOTH ANCHOR LINKS
// ===============================

document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", e => {
        const target = document.querySelector(link.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    });
});

// Recalculate trigger points once fonts and images have settled
window.addEventListener("load", () => {
    document.body.classList.add("loaded");
    ScrollTrigger.refresh();
});

document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());

// ===============================
// CONSOLE BRANDING
// ===============================

console.log("%c Ambadas Studio", "font-size:24px;font-weight:bold;color:#ff7a18;");
console.log("%c Video Editor & Motion Designer", "font-size:14px;color:white;");
