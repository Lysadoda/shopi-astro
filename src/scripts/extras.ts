const initialized = new WeakSet<HTMLElement>();

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-extras-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupExtrasSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const container = root.querySelector<HTMLElement>('[data-extras-observe]');
  const glows = Array.from(root.querySelectorAll<HTMLElement>('[data-extras-glow]'));

  let isPrewarmed = false;

  const setGlowRunning = (running: boolean) => {
    const active = running && !reducedMotionMq.matches;
    glows.forEach((glow) => glow.classList.toggle('play-animation', active));
  };

  if ('IntersectionObserver' in window) {
    const prewarmObs = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((e) => e.isIntersecting) && !isPrewarmed) {
          isPrewarmed = true;
          prewarmImages(root);
          obs.disconnect();
        }
      },
      { rootMargin: '800px 0px' },
    );
    prewarmObs.observe(root);

    if (container) {
      const glowObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => setGlowRunning(entry.isIntersecting));
        },
        { threshold: 0.5 },
      );
      glowObs.observe(container);
    }
  } else {
    prewarmImages(root);
    setGlowRunning(true);
  }

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) setGlowRunning(false);
  });
}

export function initExtrasSections() {
  document.querySelectorAll<HTMLElement>('[data-extras-root]').forEach(setupExtrasSection);
}

initExtrasSections();