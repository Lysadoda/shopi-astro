const initialized = new WeakSet<HTMLElement>();

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-stats-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupStatsSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const stage = root.querySelector<HTMLElement>('[data-stats-stage]');
  const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-stats-layer]'));

  let isPrewarmed = false;
  let hasRevealed = false;

  const reveal = () => {
    if (hasRevealed) return;
    hasRevealed = true;
    layers.forEach((layer) => {
      layer.classList.remove('motion-safe:opacity-0', 'motion-safe:translate-y-4');
      layer.classList.add('opacity-100', 'translate-y-0');
    });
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

    if (stage) {
      const revealObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
            obs.disconnect();
          }
        },
        { threshold: 0 },
      );
      revealObs.observe(stage);
    }
  } else {
    prewarmImages(root);
    reveal();
  }
}

export function initStatsSections() {
  document.querySelectorAll<HTMLElement>('[data-stats-root]').forEach(setupStatsSection);
}

initStatsSections();