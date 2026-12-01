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

// ===== Câbles : rayures du câble Contact une fois branchés =====
const patch = document.querySelector(".patch");
if (patch) setTimeout(() => patch.classList.add("loaded"), reduceMotion ? 0 : 2000);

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
document.querySelectorAll("#year").forEach(el => { el.textContent = new Date().getFullYear(); });
