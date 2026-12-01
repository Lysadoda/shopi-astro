const initialized = new WeakSet<HTMLElement>();

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-support-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupSupportSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const statsContainer = root.querySelector<HTMLElement>('[data-support-stats]');
  const statItems = Array.from(root.querySelectorAll<HTMLElement>('[data-support-stat-item]'));

  let isPrewarmed = false;
  let hasRevealed = false;

  const reveal = () => {
    if (hasRevealed) return;
    hasRevealed = true;
    statItems.forEach((item) => {
      item.classList.remove('motion-safe:opacity-0', 'motion-safe:translate-x-4');
      item.classList.add('opacity-100', 'translate-x-0');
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

    if (statsContainer) {
      const revealObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
            obs.disconnect();
          }
        },
        { rootMargin: '-100px' },
      );
      revealObs.observe(statsContainer);
    }
  } else {
    prewarmImages(root);
    reveal();
  }
}

export function initSupportSections() {
  document.querySelectorAll<HTMLElement>('[data-support-root]').forEach(setupSupportSection);
}

initSupportSections();