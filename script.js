// =========================================================
// Portfolio — Babacar Djitte
// =========================================================
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Menu mobile =====
const toggle = document.querySelector(".nav-toggle");
const links = document.querySelector(".nav-links");
const setMenu = open => {
  if (!toggle || !links) return;
  links.classList.toggle("open", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
};
if (toggle && links) {
  toggle.addEventListener("click", () => setMenu(!links.classList.contains("open")));
  links.querySelectorAll("a").forEach(a => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
  window.addEventListener("resize", () => { if (window.innerWidth > 900) setMenu(false); });
}

// ===== Bordure de la barre de nav au défilement =====
const nav = document.querySelector(".nav");
const onScroll = () => nav && nav.classList.toggle("scrolled", window.scrollY > 10);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ===== « Haut de page » =====
document.querySelectorAll("[data-top]").forEach(a =>
  a.addEventListener("click", e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); })
);

// ===== Accueil : transcription en direct =====
// L'onde « écoute », puis chaque phrase s'écrit mot à mot à son horodatage,
// comme dans l'outil de transcription construit en stage.
const live = document.querySelector(".live");
if (live) {
  const wave = live.querySelector(".wave");
  const BARS = 48;
  for (let i = 0; i < BARS; i++) {
    const b = document.createElement("span");
    // Enveloppe de voix : plus haute au centre, irrégulière
    const env = Math.sin((i + 1) / (BARS + 1) * Math.PI);
    b.style.setProperty("--h", (0.25 + env * 0.75 * (0.55 + Math.random() * 0.45)).toFixed(2));
    b.style.setProperty("--d", (0.55 + Math.random() * 0.7).toFixed(2) + "s");
    b.style.setProperty("--o", (-Math.random()).toFixed(2) + "s");
    wave.appendChild(b);
  }

  const lines = [...live.querySelectorAll(".transcript li")];
  const clock = live.querySelector(".live-clock");
  const state = live.querySelector(".live-state");
  const fmt = sec => "00:" + String(Math.min(59, sec)).padStart(2, "0");

  if (reduceMotion) {
    live.classList.add("finished");
    clock.textContent = "00:14";
    state.textContent = "Compte-rendu prêt";
  } else {
    live.classList.add("listening");
    // Chaque mot devient un span révélé à son tour (le texte complet reste lisible par les lecteurs d'écran)
    const words = [];
    lines.forEach(li => {
      const p = li.querySelector("p");
      const parts = p.textContent.split(/(\s+)/);
      p.textContent = "";
      parts.forEach(t => {
        if (/^\s+$/.test(t)) { p.append(t); return; }
        const w = document.createElement("span");
        w.className = "w";
        w.textContent = t;
        p.append(w);
        words.push({ w, li });
      });
    });
    let k = 0;
    const SPEED = 165; // ms par mot
    const tick = now => {
      const elapsed = now - start;
      clock.textContent = fmt(Math.floor(elapsed / 1000 * 1.6));
      while (k < words.length && elapsed > 500 + k * SPEED) {
        words[k].li.classList.add("on");
        words[k].w.classList.add("in");
        k++;
      }
      if (k < words.length) requestAnimationFrame(tick);
      else setTimeout(() => {
        live.classList.remove("listening");
        live.classList.add("finished");
        clock.textContent = "00:14";
        state.textContent = "Compte-rendu prêt";
      }, 600);
    };
    let start = 0;
    const begin = () => { start = performance.now(); requestAnimationFrame(tick); };
    // Démarre quand le panneau devient visible (utile sur mobile, où il est sous l'écran d'accueil)
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { io.disconnect(); begin(); }
      }, { threshold: 0.35 });
      io.observe(live);
    } else begin();
  }
}

// ===== Filtre des projets =====
const filterBtns = document.querySelectorAll(".filters button");
filterBtns.forEach(btn =>
  btn.addEventListener("click", () => {
    filterBtns.forEach(b => { b.classList.remove("active"); b.setAttribute("aria-pressed", "false"); });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");
    const f = btn.dataset.filter;
    document.querySelectorAll(".project").forEach(p => p.classList.toggle("hidden", f !== "all" && p.dataset.cat !== f));
  })
);

// ===== Transition douce entre les pages =====
if (!reduceMotion) {
  document.querySelectorAll("a[href$='.html']").forEach(a => {
    a.addEventListener("click", e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(() => { window.location.href = a.getAttribute("href"); }, 200);
    });
  });
  window.addEventListener("pageshow", e => { if (e.persisted) document.body.classList.remove("leaving"); });
}

// ===== Année automatique =====
document.querySelectorAll("#year, .yr").forEach(el => { el.textContent = new Date().getFullYear(); });
