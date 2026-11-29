const initialized = new WeakSet<HTMLElement>();

function setupPlansSlider(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const track = root.querySelector<HTMLElement>('[data-plans-track]');
  const slides = Array.from(root.querySelectorAll<HTMLElement>('[data-plans-slide]'));
  const dotsContainer = root.querySelector<HTMLElement>('[data-plans-dots]');
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-plans-dot]'));

  if (!track || !slides.length || !dotsContainer || !dots.length) return;

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  let activeIndex = 0;
  let rafId: number | undefined;

  const setActiveDot = (nextIndex: number) => {
    if (nextIndex === activeIndex) return;
    activeIndex = nextIndex;
    dots.forEach((dot, idx) => {
      const selected = idx === activeIndex;
      dot.classList.toggle('opacity-100', selected);
      dot.classList.toggle('opacity-50', !selected);
      dot.setAttribute('aria-pressed', String(selected));
    });
  };

  const syncActiveFromScroll = () => {
    rafId = undefined;
    if (dotsContainer.offsetParent === null) return;

    const maxScroll = track.scrollWidth - track.clientWidth;
    if (maxScroll <= 0) return;

    if (track.scrollLeft <= 2) {
      setActiveDot(0);
      return;
    }
    if (track.scrollLeft >= maxScroll - 2) {
      setActiveDot(slides.length - 1);
      return;
    }

    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let closestIdx = 0;
    let closestDist = Infinity;

    slides.forEach((slide, idx) => {
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const dist = Math.abs(slideCenter - trackCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });

    setActiveDot(closestIdx);
  };

  track.addEventListener(
    'scroll',
    () => {
      if (rafId !== undefined) return;
      rafId = window.requestAnimationFrame(syncActiveFromScroll);
    },
    { passive: true },
  );

  dots.forEach((dot, idx) => {
    dot.addEventListener('click', () => {
      const slide = slides[idx];
      if (!slide) return;

      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      const targetLeft = Math.max(
        0,
        Math.min(maxScroll, slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2),
      );

      setActiveDot(idx);
      track.scrollTo({
        left: targetLeft,
        behavior: reducedMotionMq.matches ? 'auto' : 'smooth',
      });
    });
  });

  window.addEventListener('resize', syncActiveFromScroll);
}

export function initPlansSections() {
  document.querySelectorAll<HTMLElement>('[data-plans-root]').forEach(setupPlansSlider);
}

initPlansSections();