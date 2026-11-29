const initialized = new WeakSet<HTMLElement>();

const SPOTLIGHT_LERP = 0.2;

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-int-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupIntegrationsSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const heading = root.querySelector<HTMLElement>('[data-int-heading]');
  const stage = root.querySelector<HTMLElement>('[data-int-stage]');
  const marquee = root.querySelector<HTMLElement>('[data-int-marquee]');
  const strips = Array.from(root.querySelectorAll<HTMLElement>('[data-int-strip]'));
  const spotlight = root.querySelector<HTMLElement>('[data-int-spotlight]');

  let hasRevealed = false;
  let isPrewarmed = false;

  const reveal = () => {
    if (hasRevealed) return;
    hasRevealed = true;
    heading?.classList.remove('md:motion-safe:opacity-0');
    heading?.classList.add('md:motion-safe:opacity-100');
    marquee?.classList.remove('motion-safe:opacity-0');
    marquee?.classList.add('motion-safe:opacity-100');
  };

  const setMarqueeRunning = (running: boolean) => {
    strips.forEach((strip) => {
      // Only override inline playState when offscreen so CSS group-hover:paused still works while visible
      strip.style.animationPlayState = running ? '' : 'paused';
    });
  };

  const prewarm = () => {
    if (isPrewarmed) return;
    isPrewarmed = true;
    prewarmImages(root);
  };

  if (reducedMotionMq.matches) {
    reveal();
  }

  if ('IntersectionObserver' in window) {
    const prewarmObs = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          prewarm();
        }
      },
      { rootMargin: '800px 0px' },
    );
    prewarmObs.observe(root);

    // Pause horizontal marquee animation while section is offscreen
    const motionObs = new IntersectionObserver(
      (entries) => {
        const inView = entries.some((e) => e.isIntersecting);
        setMarqueeRunning(inView && !reducedMotionMq.matches);
      },
      { rootMargin: '200px 0px' },
    );
    motionObs.observe(root);

    // Reveal fade-in at 25% visibility of stage (matches AppsSection threshold: 0.25)
    if (stage) {
      const revealObs = new IntersectionObserver(
        (entries, obs) => {
          if (entries.some((e) => e.isIntersecting)) {
            reveal();
            obs.disconnect();
          }
        },
        { threshold: 0.25 },
      );
      revealObs.observe(stage);
    }
  } else {
    prewarm();
    reveal();
  }

  // Spotlight radial gradient tracking on hover/click
  if (stage && spotlight) {
    let isHovered = false;
    let rect = stage.getBoundingClientRect();
    let curX = 0;
    let curY = 0;

    const updateRect = () => {
      if (isHovered) rect = stage.getBoundingClientRect();
    };

    const paintSpotlight = (x: number, y: number) => {
      spotlight.style.background = `radial-gradient(circle at ${x}px ${y}px, white, #000a1e 30%)`;
    };

    stage.addEventListener('mouseenter', (e) => {
      isHovered = true;
      rect = stage.getBoundingClientRect();
      curX = e.clientX - rect.left;
      curY = e.clientY - rect.top;
      paintSpotlight(curX, curY);
    });

    stage.addEventListener('mouseleave', () => {
      isHovered = false;
    });

    stage.addEventListener('mousemove', (e) => {
      if (!isHovered) return;
      const targetX = e.clientX - rect.left;
      const targetY = e.clientY - rect.top;
      const isInit = curX === 0 && curY === 0;
      curX = isInit ? targetX : curX + (targetX - curX) * SPOTLIGHT_LERP;
      curY = isInit ? targetY : curY + (targetY - curY) * SPOTLIGHT_LERP;
      paintSpotlight(curX, curY);
    });

    stage.addEventListener('click', (e) => {
      rect = stage.getBoundingClientRect();
      curX = e.clientX - rect.left;
      curY = e.clientY - rect.top;
      paintSpotlight(curX, curY);
    });

    document.addEventListener('scroll', updateRect, { passive: true });
    window.addEventListener('resize', updateRect, { passive: true });
  }

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) {
      reveal();
      setMarqueeRunning(false);
    }
  });
}

export function initIntegrationsSections() {
  document.querySelectorAll<HTMLElement>('[data-int-root]').forEach(setupIntegrationsSection);
}

initIntegrationsSections();