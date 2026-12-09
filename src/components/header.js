export function initHeader() {
  const headerHTML = `
    <header class="site-header">
      <div class="container">
        <a href="/" class="logo">大雋工作室</a>
        <button class="menu-toggle" type="button" aria-label="開啟選單" aria-controls="site-nav">
          <span></span>
          <span></span>
          <span></span>
        </button>
        <nav class="site-nav" id="site-nav" aria-label="主選單">
          <ul class="nav-links">
            <li class="nav-home"><a href="/">首頁 Home</a></li>
            <li><a href="/portfolio.html">空間故事 Portfolio</a></li>
            <li><a href="/about.html">設計哲學 About</a></li>
            <li><a href="/contact.html#process">服務流程 Process</a></li>
            <li><a href="/contact.html#contact">預約諮詢 Contact</a></li>
          </ul>
        </nav>
      </div>
    </header>
  `;

  // Inject header at the beginning of the body
  document.body.insertAdjacentHTML('afterbegin', headerHTML);

  // Skip link for keyboard users
  const main = document.querySelector('main');
  if (main && !main.id) main.id = 'main-content';
  document.body.insertAdjacentHTML('afterbegin', '<a href="#main-content" class="skip-link">跳至主要內容</a>');

  const header = document.querySelector('.site-header');

  // Mark the current page in the nav so visitors always know where they are
  const path = location.pathname;
  const activeHref =
    path.includes('portfolio') || path.includes('case-study') ? '/portfolio.html'
    : path.includes('about') ? '/about.html'
    : path.includes('contact') ? '/contact.html#contact'
    : null;
  if (activeHref) {
    const link = header.querySelector(`.nav-links a[href="${activeHref}"]`);
    if (link) {
      link.classList.add('is-active');
      link.setAttribute('aria-current', 'page');
    }
  }

  // Check if we are on a page that needs a light theme header initially (no hero image at top)
  const isLightTheme = document.body.dataset.headerTheme === 'light';
  if (isLightTheme) {
    header.classList.add('theme-light');
  }

  const throttle = (fn, wait) => {
    let time = Date.now();
    return function() {
      if ((time + wait - Date.now()) < 0) {
        fn();
        time = Date.now();
      }
    };
  };

  // Scroll listener for sticky glassmorphism effect
  window.addEventListener('scroll', throttle(() => {
    if (window.scrollY > 50) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  }, 50));

  // Mobile Menu Toggle
  const toggleBtn = header.querySelector('.menu-toggle');
  const siteNav = header.querySelector('.site-nav');

  if (toggleBtn && siteNav) {
    const navLinksList = [...siteNav.querySelectorAll('.nav-links a')];

    const setMenu = (open) => {
      toggleBtn.classList.toggle('is-active', open);
      siteNav.classList.toggle('is-open', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
      // The button is the close button too, so its name has to change with it
      toggleBtn.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');

      if (open) {
        document.body.style.overflow = 'hidden';
        header.classList.add('is-scrolled'); // Force glassmorphism when open
        // Hand focus to the first item so the menu is usable from a keyboard.
        // The overlay transitions out of visibility:hidden, and focus() is a
        // no-op while an element is still hidden — wait for the next frame.
        requestAnimationFrame(() => requestAnimationFrame(() => navLinksList[0]?.focus()));
      } else {
        document.body.style.overflow = '';
        if (window.scrollY <= 50) header.classList.remove('is-scrolled');
      }
    };

    const isOpen = () => siteNav.classList.contains('is-open');

    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.addEventListener('click', () => setMenu(!isOpen()));

    navLinksList.forEach(link => link.addEventListener('click', () => setMenu(false)));

    // Escape closes the menu and returns focus to the button that opened it —
    // without this a keyboard user who opens the menu has no way back out.
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isOpen()) {
        setMenu(false);
        toggleBtn.focus();
      }
    });

    // Keep Tab inside the open overlay; the page behind it is still focusable
    // otherwise, so focus silently disappears under the full-screen menu.
    siteNav.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab' || !isOpen() || navLinksList.length === 0) return;
      const first = navLinksList[0];
      const last = navLinksList[navLinksList.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });

    // Returning to desktop width while the menu is open would leave the body
    // scroll-locked with no visible menu to close.
    window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
      if (e.matches && isOpen()) setMenu(false);
    });
  }
}
