import projectsData from '../data/cms-mock.json';
import { initAnimations } from './animations.js';

/**
 * Every photograph is stored at full width (mostly 1600px) alongside an
 * 800px variant generated from it. A phone renders these into slots around
 * 350 CSS px wide, so without this it downloads roughly four times the
 * pixels it can display. `sizes` tells the browser how wide the slot will
 * actually be, and it picks the cheaper file on its own.
 */
function srcset(src) {
  const small = src.replace(/\.jpg$/i, '-800.jpg');
  return small === src ? '' : `srcset="${small} 800w, ${src} 1600w"`;
}

export function initPortfolioCMS() {
  const grid = document.getElementById('portfolio-grid');
  
  if (!grid) return;

  const renderProjects = () => {
    grid.innerHTML = ''; 
    let filtered = projectsData;
    
    if (filtered.length === 0) {
      grid.innerHTML = '<p class="text-center" style="grid-column: 1/-1;">暫無專案。</p>';
      return;
    }

    filtered.forEach((project, index) => {
      const staggerClass = `stagger-${(index % 5) + 1}`;
      const card = document.createElement('a');
      card.href = `/case-study.html?id=${project.id}`;
      card.className = `portfolio-card img-hover-scale fade-up ${staggerClass}`;
      card.innerHTML = `
        <img src="${project.image}" ${srcset(project.image)}
             sizes="(max-width: 768px) 92vw, (max-width: 1200px) 46vw, 620px"
             alt="${project.title}｜${project.category}" loading="lazy" decoding="async" />
        <div class="portfolio-card-info">
          <p class="text-sm-cjk" style="color: var(--color-accent); margin-bottom: 0.5rem;">${project.category}・${project.sizeLabel}</p>
          <h3 class="heading-small">${project.title}</h3>
          <span class="portfolio-card-cta">View Case</span>
        </div>
      `;
      grid.appendChild(card);
    });

    setTimeout(() => initAnimations(), 50);
  };

  renderProjects();
}

const SITE = 'https://design-wedsite.vercel.app';
const BRAND = '大雋室內裝潢設計工作室';

/**
 * All twelve projects are served from the one case-study.html file, so the
 * static <head> describes none of them. Left alone, every project carries the
 * same canonical URL, the same og:url and the same og:image — which tells
 * search engines the twelve pages are one duplicated page, and makes a shared
 * link to any project show the first project's photograph. This rewrites the
 * head for the project actually on screen.
 */
function applyCaseStudySEO(project) {
  const url = `${SITE}/case-study.html?id=${project.id}`;
  const image = SITE + (project.heroImage || project.image);
  // The challenge line is the most descriptive sentence we hold per project.
  const desc = `${project.title}｜${project.category}。${project.challenge}`.slice(0, 155);

  const set = (selector, attr, value) => {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(selector.startsWith('link') ? 'link' : 'meta');
      const m = selector.match(/\[(property|name|rel)="([^"]+)"\]/);
      if (m) el.setAttribute(m[1], m[2]);
      document.head.appendChild(el);
    }
    el.setAttribute(attr, value);
  };

  set('meta[name="description"]', 'content', desc);
  set('link[rel="canonical"]', 'href', url);

  set('meta[property="og:title"]', 'content', `${project.title}｜${project.category} | ${BRAND}`);
  set('meta[property="og:description"]', 'content', desc);
  set('meta[property="og:image"]', 'content', image);
  set('meta[property="og:url"]', 'content', url);
  set('meta[property="og:type"]', 'content', 'article');

  set('meta[name="twitter:card"]', 'content', 'summary_large_image');
  set('meta[name="twitter:title"]', 'content', `${project.title}｜${project.category}`);
  set('meta[name="twitter:description"]', 'content', desc);
  set('meta[name="twitter:image"]', 'content', image);

  // Structured data so the project can surface as a rich result
  let ld = document.getElementById('cs-jsonld');
  if (!ld) {
    ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = 'cs-jsonld';
    document.head.appendChild(ld);
  }
  ld.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    headline: `${project.title}｜${project.category}`,
    description: desc,
    image,
    url,
    genre: project.category,
    creator: { '@type': 'Organization', name: BRAND, url: SITE },
  });
}

export function initCaseStudy() {
  const urlParams = new URLSearchParams(window.location.search);
  const idParam = urlParams.get('id');
  const project = projectsData.find(p => String(p.id) === String(idParam));

  // A missing or unknown id used to render project 1 under whatever URL was
  // asked for, so /case-study.html?id=999 answered 200 with someone else's
  // house. Send those visitors to the index instead of showing the wrong home.
  if (!project) {
    window.location.replace('/portfolio.html');
    return;
  }

  // Update Hero
  const heroImg = document.getElementById('cs-hero-img');
  heroImg.src = project.heroImage;
  // The hero is the largest thing painted on this page; tell the browser so
  // it is not queued behind the rest of the gallery.
  const heroSmall = project.heroImage.replace(/\.jpg$/i, '-800.jpg');
  if (heroSmall !== project.heroImage) {
    heroImg.setAttribute('srcset', `${heroSmall} 800w, ${project.heroImage} 1600w`);
    heroImg.setAttribute('sizes', '100vw');
  }
  heroImg.setAttribute('fetchpriority', 'high');
  heroImg.removeAttribute('loading');
  document.getElementById('cs-title').innerText = project.title;
  const metaEl = document.getElementById('cs-meta');
  // 類型・階段・細節 — detail is optional, so join only what exists rather
  // than leaving a dangling separator.
  if (metaEl) metaEl.innerText = [project.category, project.sizeLabel, project.members].filter(Boolean).join('・');

  // Keep the browser tab title in sync with the project
  document.title = `${project.title}｜${project.category} | 大雋室內裝潢設計工作室`;

  applyCaseStudySEO(project);

  // Update Split
  document.getElementById('cs-challenge').innerText = project.challenge;
  document.getElementById('cs-solution').innerText = project.solution;

  // Update Gallery (Vertical Stack) — entries are { src, caption } objects
  const gallery = document.getElementById('cs-gallery');
  if (gallery) {
    project.gallery.forEach((entry, idx) => {
      const src = entry.src || entry;
      const caption = entry.caption || '';
      const item = document.createElement('figure');
      item.className = 'cs-stack-item fade-up';
      item.innerHTML = `
        <img src="${src}" ${srcset(src)}
             sizes="(max-width: 768px) 100vw, 1296px"
             alt="${project.title} - ${caption || `空間實景 ${idx + 1}`}"
             loading="lazy" decoding="async" onerror="this.parentElement.style.display='none'" />
        ${caption ? `<figcaption class="cs-stack-caption">${caption}</figcaption>` : ''}
      `;
      gallery.appendChild(item);
    });
  }

  // Update Next Project
  const currentIndex = projectsData.findIndex(p => p.id === project.id);
  const nextProject = projectsData[currentIndex + 1] || projectsData[0];

  const nextContainer = document.getElementById('next-project-container');
  if (nextContainer) {
    nextContainer.style.cursor = 'pointer';
    nextContainer.innerHTML = `
      <div class="next-project-banner">
        <img src="${nextProject.heroImage || nextProject.image}" ${srcset(nextProject.heroImage || nextProject.image)} sizes="100vw"
             class="next-bg-img" loading="lazy"
             alt="下一個作品：${nextProject.title}｜${nextProject.category}" />
        <div class="next-overlay"></div>
        <div class="next-content">
          <span class="next-label text-sm">Next Project</span>
          <h2 class="next-title">
            <a href="/case-study.html?id=${nextProject.id}">${nextProject.title}</a>
          </h2>
        </div>
      </div>
    `;

    nextContainer.addEventListener('mouseenter', () => {
      const img = nextContainer.querySelector('.next-bg-img');
      const overlay = nextContainer.querySelector('.next-overlay');
      const title = nextContainer.querySelector('.next-title');
      if (img) img.style.transform = 'scale(1.05)';
      if (overlay) overlay.style.background = 'rgba(0,0,0,0.2)';
      if (title) title.style.transform = 'translateY(-10px)';
    });
    nextContainer.addEventListener('mouseleave', () => {
      const img = nextContainer.querySelector('.next-bg-img');
      const overlay = nextContainer.querySelector('.next-overlay');
      const title = nextContainer.querySelector('.next-title');
      if (img) img.style.transform = 'scale(1)';
      if (overlay) overlay.style.background = 'rgba(0,0,0,0.4)';
      if (title) title.style.transform = 'translateY(0)';
    });

    // Click handler (replaces inline onclick)
    nextContainer.addEventListener('click', () => {
      const link = nextContainer.querySelector('a');
      if (link) window.location.href = link.href;
    });
  }
}
