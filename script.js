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

// ===== Terminal interactif =====
const term = document.querySelector(".term");
const termOpen = document.querySelector(".term-open");
if (term && termOpen && typeof term.showModal === "function") {
  const out = term.querySelector(".term-out");
  const form = term.querySelector(".term-line");
  const input = term.querySelector("#term-in");
  const history = [];
  let hIndex = 0;
  let greeted = false;

  const norm = t => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  const esc = t => t.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const print = (html, cls) => { const p = document.createElement("p"); if (cls) p.className = cls; p.innerHTML = html; out.append(p); out.scrollTop = out.scrollHeight; };
  const text = sel => [...document.querySelectorAll(sel)].map(el => el.textContent.replace(/\s+/g, " ").trim());

  const sections = {
    "a-propos": "À propos", "apropos": "À propos", "competences": "Compétences",
    "parcours": "Parcours", "projets": "Projets", "contact": "Contact"
  };
  const go = id => {
    const target = document.getElementById(id === "apropos" ? "a-propos" : id);
    if (!target) return false;
    term.close();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    return true;
  };

  const commands = {
    help: () => {
      [["whoami", "qui je suis"], ["ls", "les sections du portfolio"], ["cd &lt;section&gt;", "aller à une section"],
       ["competences", "mes compétences"], ["projets", "mes projets"], ["parcours", "ma formation et mon stage"],
       ["contact", "me joindre"], ["cv", "télécharger mon CV"], ["ping babacar", "vérifier ma disponibilité"],
       ["clear", "effacer l'écran"], ["exit", "fermer le terminal"]]
        .forEach(([c, d]) => print(`<span class="ok">${c.padEnd(16)}</span><span class="dim">${d}</span>`));
    },
    whoami: () => {
      print(`<span class="hl">Babacar Djitte</span>`);
      print(esc(document.querySelector(".role").textContent));
      print(esc(document.querySelector(".pitch").textContent), "dim");
    },
    ls: () => print(Object.keys(sections).filter(k => k !== "apropos").map(k => `<span class="ok">${k}/</span>`).join("  ")),
    cd: arg => {
      const k = norm(arg || "").replace(/\/$/, "").replace(/^\.\//, "");
      if (!k || k === "~") { term.close(); window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); return; }
      if (!(k in sections) || !go(k)) print(`cd : ${esc(arg)} : section introuvable. Tapez <span class="ok">ls</span>.`);
    },
    competences: () => document.querySelectorAll(".skill").forEach(sk => {
      print(`<span class="hl">${esc(sk.querySelector("h3").textContent)}</span>`);
      print("  " + esc([...sk.querySelectorAll(".tags li")].map(li => li.textContent).join(", ")), "dim");
    }),
    projets: () => document.querySelectorAll(".project").forEach((pr, i) => {
      print(`<span class="ok">[${i + 1}]</span> <span class="hl">${esc(pr.querySelector("h3").textContent)}</span>`);
      print("    " + esc([...pr.querySelectorAll(".tags li")].map(li => li.textContent).join(", ")), "dim");
    }),
    parcours: () => document.querySelectorAll(".timeline > li").forEach(li => {
      print(`<span class="ok">${esc(li.querySelector(".tl-date").textContent)}</span>  ${esc((h => { h.querySelector(".now")?.remove(); return h.textContent.replace(/\s+/g, " ").trim(); })(li.querySelector("h3").cloneNode(true)))}`);
      print("    " + esc(li.querySelector(".tl-where").textContent), "dim");
    }),
    contact: () => {
      print(`e-mail    <a href="mailto:djittebabacar@yahoo.com">djittebabacar@yahoo.com</a>`);
      print(`linkedin  <a href="https://www.linkedin.com/in/babacar-djitte-8b0a7b388/" target="_blank" rel="noopener">babacar-djitte</a>`);
    },
    cv: () => print(`<a href="cv.pdf" download="CV_Babacar_Djitte.pdf">CV_Babacar_Djitte.pdf</a> <span class="dim">(cliquez pour télécharger)</span>`),
    ping: arg => {
      const host = esc(arg || "babacar");
      print(`PING ${host} : 56 octets de données`);
      [0.42, 0.39, 0.44].forEach((t, i) => setTimeout(() => print(`64 octets depuis ${host} : seq=${i + 1} temps=${t} ms`, "dim"), 260 * (i + 1)));
      setTimeout(() => print(`<span class="ok">3 paquets envoyés, 3 reçus, 0 % de perte.</span> ${host === "babacar" ? `<span class="hl">Disponible pour une alternance.</span>` : ""}`), 1000);
    },
    traceroute: () => document.querySelectorAll(".trace li a").forEach(a => print(`${a.querySelector("i").textContent}  ${a.querySelector("b").textContent.padEnd(14)}<span class="dim">${a.querySelector("em").textContent}</span>`)),
    date: () => print(new Date().toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" })),
    clear: () => { out.innerHTML = ""; },
    exit: () => term.close(),
    sudo: () => print(`Permission refusée. Pour me recruter, essayez plutôt <span class="ok">contact</span>.`)
  };
  commands["a-propos"] = commands.apropos = () => go("a-propos");
  commands.man = commands.help;
  commands.pwd = () => print("/home/babacar/portfolio");
  const names = Object.keys(commands).concat(Object.keys(sections).map(k => "cd " + k)).sort();

  const run = raw => {
    const line = raw.trim();
    print(esc(line), "cmd");
    if (!line) return;
    history.push(line); hIndex = history.length;
    const [name, ...rest] = line.split(/\s+/);
    const fn = commands[norm(name)];
    if (fn) fn(rest.join(" "));
    else print(`${esc(name)} : commande introuvable. Tapez <span class="ok">help</span>.`);
  };

  const open = () => {
    if (term.open) return;
    term.showModal();
    if (!greeted) {
      greeted = true;
      print(`Bienvenue sur le portfolio de <span class="hl">Babacar Djitte</span>.`);
      print(`Tapez <span class="ok">help</span> pour voir les commandes. <span class="dim">Tab complète, ↑ ↓ rappellent l'historique.</span>`, "dim");
    }
    input.focus();
  };

  termOpen.addEventListener("click", open);
  term.querySelector(".term-close").addEventListener("click", () => term.close());
  term.addEventListener("click", e => { if (e.target === term) term.close(); });
  term.addEventListener("close", () => termOpen.focus({ preventScroll: true }));
  form.addEventListener("submit", e => { e.preventDefault(); run(input.value); input.value = ""; });
  input.addEventListener("keydown", e => {
    if (e.key === "ArrowUp" && history.length) { e.preventDefault(); hIndex = Math.max(0, hIndex - 1); input.value = history[hIndex]; }
    else if (e.key === "ArrowDown" && history.length) { e.preventDefault(); hIndex = Math.min(history.length, hIndex + 1); input.value = history[hIndex] || ""; }
    else if (e.key === "Tab") {
      e.preventDefault();
      const v = input.value.toLowerCase();
      const match = names.filter(n => n.startsWith(v));
      if (match.length === 1) input.value = match[0] + " ";
      else if (match.length > 1 && v) print(match.join("  "), "dim");
    }
  });
  document.addEventListener("keydown", e => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    e.preventDefault();
    open();
  });
}

// ===== Année automatique =====
document.querySelectorAll(".yr").forEach(el => { el.textContent = new Date().getFullYear(); });
