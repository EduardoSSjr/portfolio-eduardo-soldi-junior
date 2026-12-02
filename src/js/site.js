import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import resumeUrl from "../../assets/documents/EduardoSoldiCV.pdf?url";
import { ORIGIN_LABELS, isOpenSource, projects } from "./projects.js";

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const themeToggle = document.querySelector(".theme-toggle");
const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const siteHeader = document.querySelector(".site-header");
const showcase = document.querySelector("#projects-showcase");
const currentYear = document.querySelector("#current-year");
// Mesmo breakpoint do bloco @media (max-width: 880px) do CSS.
const narrowScreen = window.matchMedia("(max-width: 880px)");

function setupTheme() {
  if (!themeToggle) return;

  const icon = themeToggle.querySelector(".theme-toggle-icon");
  const label = themeToggle.querySelector(".theme-toggle-label");

  themeToggle.addEventListener("click", () => {
    const isLight = document.documentElement.dataset.theme !== "light";

    document.documentElement.dataset.theme = isLight ? "light" : "dark";
    themeToggle.setAttribute("aria-pressed", String(isLight));
    themeToggle.setAttribute("aria-label", isLight ? "Ativar modo escuro" : "Ativar modo claro");
    icon.textContent = isLight ? "☾" : "☼";
    label.textContent = isLight ? "Escuro" : "Claro";
  });
}

function setupResumeLinks() {
  document.querySelectorAll(".resume-download").forEach((link) => {
    link.href = resumeUrl;
    link.download = "Curriculo-Eduardo-Soldi-Junior.pdf";
  });
}

// Posição do projeto na lista, a partir de 1 e com dois dígitos: 0 -> "01".
const formatOrdinal = (index) => String(index + 1).padStart(2, "0");
// Nome curto exibido na lista: o título antes do travessão.
const shortTitle = (project) => project.title.split(" — ")[0];

function renderProjectPanel(project, index) {
  const titleId = `projeto-${index + 1}-titulo`;
  const technologies = project.technologies
    .map((technology) => `<li>${technology}</li>`)
    .join("");

  return `
    <div class="showcase-top">
      <div class="showcase-tags">
        <span class="showcase-origin">${ORIGIN_LABELS[project.origin]}</span>
        <small>${project.highlight}</small>
        ${project.inProgress ? `<span class="showcase-status">Em evolução</span>` : ""}
      </div>
      <span class="showcase-count">${formatOrdinal(index)} / ${formatOrdinal(projects.length - 1)}</span>
    </div>
    <h3 id="${titleId}">${project.title}</h3>
    <p class="showcase-description">${project.description}</p>
    <div class="showcase-details">
      <div>
        <span>Contexto</span>
        <p>${project.context}</p>
      </div>
      <div>
        <span>Resultado</span>
        <p>${project.impact}</p>
      </div>
    </div>
    <ul class="showcase-technologies" aria-label="Tecnologias usadas">${technologies}</ul>
    ${
      isOpenSource(project)
        ? `<a class="showcase-repository" href="${project.repository}" target="_blank" rel="noreferrer">
            Ver no GitHub <span aria-hidden="true">↗</span>
          </a>`
        : ""
    }
  `;
}

// A Vitrine: os projetos em sequência e, no desktop, uma lista fixa ao lado que
// destaca o projeto na tela. A rolagem é sempre a do navegador: nada prende a
// página nem a puxa sozinho.
function setupShowcase() {
  if (!showcase) return;

  const list = showcase.querySelector(".showcase-nav-list");
  const container = showcase.querySelector(".showcase-projects");

  const articles = projects.map((project, index) => {
    const article = document.createElement("article");
    article.className = "showcase-panel";
    article.id = `projeto-${index + 1}`;
    article.tabIndex = -1; // recebe o foco ao ser escolhido na lista
    article.setAttribute("aria-labelledby", `${article.id}-titulo`);
    article.innerHTML = renderProjectPanel(project, index);
    return article;
  });

  const links = projects.map((project, index) => {
    const item = document.createElement("li");
    item.innerHTML = `
      <a class="showcase-nav-link" href="#${articles[index].id}">
        <span class="showcase-nav-number" aria-hidden="true">${formatOrdinal(index)}</span>
        <span class="showcase-nav-title">${shortTitle(project)}</span>
        <span class="showcase-nav-origin">${ORIGIN_LABELS[project.origin]}</span>
      </a>
    `;
    list.append(item);
    return item.firstElementChild;
  });

  container.replaceChildren(...articles);

  function highlight(index) {
    links.forEach((link, linkIndex) => {
      if (linkIndex === index) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  // O link funciona sem JS (âncora). Com JS, a rolagem é suave — exceto com
  // prefers-reduced-motion — e o foco vai para o projeto, como num salto de âncora.
  links.forEach((link, index) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const article = articles[index];
      article.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
      article.focus({ preventScroll: true });
    });
  });

  // Scrollspy: o projeto que cruza uma faixa fina perto de 40% da altura da tela
  // é o "atual". Fora da seção, o último destaque permanece.
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) highlight(articles.indexOf(entry.target));
      });
    },
    { rootMargin: "-38% 0px -58% 0px", threshold: 0 },
  );
  articles.forEach((article) => observer.observe(article));
  highlight(0);
}

function setupMenu() {
  if (!menuToggle || !navLinks) return;

  const closeMenu = () => {
    navLinks.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Abrir menu");
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
  });

  navLinks.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenu();
  });

  narrowScreen.addEventListener("change", () => {
    if (!narrowScreen.matches) closeMenu();
  });
}

function setupHeader() {
  if (!siteHeader) return;

  const updateHeader = () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 20);
  };

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

function setupSectionNavigation() {
  const sections = document.querySelectorAll("main section[id]");
  const anchors = document.querySelectorAll('.nav-links a[href^="#"]');

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        anchors.forEach((anchor) => {
          const isCurrent = anchor.getAttribute("href") === `#${entry.target.id}`;
          anchor.toggleAttribute("aria-current", isCurrent);
        });
      });
    },
    { rootMargin: "-34% 0px -58%", threshold: 0 },
  );

  sections.forEach((section) => observer.observe(section));
}

function setupPointerInteractions() {
  if (!window.matchMedia("(pointer: fine)").matches || reducedMotion.matches) return;

  const heroVisual = document.querySelector(".hero-visual");

  heroVisual?.addEventListener("pointermove", (event) => {
    const bounds = heroVisual.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;

    heroVisual.style.setProperty("--pointer-x", `${x * 100}%`);
    heroVisual.style.setProperty("--pointer-y", `${y * 100}%`);
    heroVisual.style.setProperty("--tilt-x", `${(0.5 - y) * 4}deg`);
    heroVisual.style.setProperty("--tilt-y", `${(x - 0.5) * 4}deg`);
  });

  heroVisual?.addEventListener("pointerleave", () => {
    heroVisual.style.setProperty("--pointer-x", "50%");
    heroVisual.style.setProperty("--pointer-y", "50%");
    heroVisual.style.setProperty("--tilt-x", "0deg");
    heroVisual.style.setProperty("--tilt-y", "0deg");
  });
}

function setupMotion() {
  if (reducedMotion.matches) return;

  const heroTimeline = gsap.timeline({ defaults: { ease: "power3.out" } });
  heroTimeline
    .from(".site-header", { y: -16, opacity: 0, duration: 0.55 })
    .from(
      "[data-hero-reveal]",
      { y: 26, opacity: 0, duration: 0.72, stagger: 0.07 },
      "-=0.22",
    )
    .from(
      ".capability-card",
      { x: 22, opacity: 0, duration: 0.5, stagger: 0.08 },
      "-=0.42",
    );

  gsap.utils.toArray("[data-scroll-reveal]").forEach((element) => {
    gsap.from(element, {
      y: 28,
      opacity: 0,
      duration: 0.68,
      ease: "power3.out",
      scrollTrigger: {
        trigger: element,
        start: "top 88%",
        once: true,
      },
    });
  });
}

currentYear.textContent = new Date().getFullYear();
setupShowcase();
setupResumeLinks();
setupTheme();
setupMenu();
setupHeader();
setupSectionNavigation();
setupPointerInteractions();
setupMotion();
