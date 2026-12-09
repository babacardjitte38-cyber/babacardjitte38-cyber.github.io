// =========================================================
// Portfolio — Babacar Djitte
// =========================================================
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ===== Traceroute : les sauts apparaissent un par un, puis le paquet suit la lecture =====
const trace = document.querySelector(".trace");
if (trace) {
  const hops = [...trace.querySelectorAll("li")];
  const links = hops.map(li => li.querySelector("a"));
  const packet = trace.querySelector(".packet");
  const list = trace.querySelector("ol");

  const movePacket = a => {
    if (!packet || !a) return;
    const li = a.parentElement;
    const y = list.offsetTop + li.offsetTop + li.offsetHeight / 2 - packet.offsetHeight / 2;
    packet.style.setProperty("--y", y + "px");
  };
  const setActive = id => {
    links.forEach(a => {
      const on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("active", on);
      if (on) { a.setAttribute("aria-current", "true"); movePacket(a); }
      else a.removeAttribute("aria-current");
    });
  };

  // Section courante : celle qui traverse le tiers haut de l'écran
  const sections = links.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const atBottom = () => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
  const io = new IntersectionObserver(entries => {
    if (atBottom()) { setActive(sections[sections.length - 1].id); return; }
    entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
  }, { rootMargin: "-30% 0px -65% 0px" });
  sections.forEach(s => io.observe(s));
  // En bas de page, la dernière section (courte) n'atteint jamais la zone : on l'active quand même
  window.addEventListener("scroll", () => {
    if (atBottom()) setActive(sections[sections.length - 1].id);
  }, { passive: true });
  window.addEventListener("resize", () => movePacket(trace.querySelector("a.active")));

  // Apparition des sauts, comme une vraie trace qui répond
  const start = () => {
    const current = trace.querySelector("a.active");
    if (current) movePacket(current); else setActive(sections[0].id);
    trace.classList.add("ready");
  };
  if (reduceMotion) { hops.forEach(li => li.classList.add("up")); start(); }
  else {
    hops.forEach((li, i) => {
      const em = li.querySelector("em");
      const value = em.textContent;
      em.textContent = "* * *";
      setTimeout(() => { li.classList.add("up"); setTimeout(() => { em.textContent = value; }, 220); }, 300 + i * 230);
    });
    setTimeout(start, 300 + hops.length * 230 + 250);
  }
}

// ===== Projet de stage : transcription en direct =====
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

// ===== Année automatique =====
document.querySelectorAll(".yr").forEach(el => { el.textContent = new Date().getFullYear(); });
