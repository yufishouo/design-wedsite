// How long the brand intro may hold the page on a first visit.
//
// It used to wait for window `load`, which waits for every font file and
// every in-view photograph. On a 4G phone that was ~5 seconds of splash
// screen over a page that had been ready to read since ~1 second — the
// first impression for exactly the visitor who matters most, someone
// arriving cold from a search result or a shared link.
//
// Now the intro lasts long enough to register, waits briefly for the web
// fonts so the headline does not reflow as it appears, and never longer.
// Both limits count from NAVIGATION START (performance.now() is zero there),
// not from when this script runs — on a phone that is already ~1s in.
const MIN_SHOW = 1100;  // ms after navigation — the name reads as a moment
const MAX_WAIT = 1800;  // ms after navigation — hard ceiling

export function initPreloader() {
  const preloader = document.getElementById('preloader');
  if (!preloader) return;

  let seen = false;
  try { seen = !!sessionStorage.getItem('dj-intro-seen'); } catch (e) { /* private mode */ }

  // Later pages in the session: an inline script in <head> already hid the
  // curtain before first paint (html.intro-seen). Just take it out of the DOM.
  if (seen) {
    preloader.remove();
    return;
  }

  document.body.style.overflow = 'hidden';

  let done = false;
  const hidePreloader = () => {
    if (done) return;
    done = true;
    const wait = Math.max(0, MIN_SHOW - performance.now());
    setTimeout(() => {
      preloader.setAttribute('aria-hidden', 'true');
      preloader.classList.add('is-loaded');
      document.body.style.overflow = '';
      try { sessionStorage.setItem('dj-intro-seen', '1'); } catch (e) { /* private mode */ }
      // Remove after the slide-up transition (1.2s in animations.css)
      setTimeout(() => preloader.remove(), 1200);
    }, wait);
  };

  // Whichever comes first: the fonts are ready, or the ceiling is reached.
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(hidePreloader);
  }
  setTimeout(hidePreloader, Math.max(0, MAX_WAIT - performance.now()));
}
