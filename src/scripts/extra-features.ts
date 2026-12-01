const initialized = new WeakSet<HTMLElement>();

const MD_MEDIA = '(min-width: 48rem)';
const MOBILE_HOLD_MS = 3200;
const MOBILE_EXIT_MS = 450;
const MOBILE_GAP_MS = 350;

function prewarmImages(root: HTMLElement, isDesktop: boolean) {
  root.setAttribute('data-ef-bg-ready', 'true');
  root.querySelectorAll<HTMLImageElement>('img[data-ef-prewarm-img]').forEach((img) => {
    if (img.dataset.efPrewarmImg === 'mobile' && isDesktop) return;
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupExtraFeaturesSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const mdMq = window.matchMedia(MD_MEDIA);
  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData =
    'connection' in navigator &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

  const mobileStage = root.querySelector<HTMLElement>('[data-ef-mobile-stage]');
  const mobileFactoids = Array.from(
    root.querySelectorAll<HTMLElement>('[data-ef-mobile-factoid]'),
  );
  const desktopStage = root.querySelector<HTMLElement>('[data-ef-desktop-stage]');
  const globeMount = root.querySelector<HTMLElement>('[data-ef-globe-canvas]');
  const desktopFallback = root.querySelector<HTMLElement>('[data-ef-desktop-fallback]');
  const copyCol = root.querySelector<HTMLElement>('[data-ef-copy-col]');
  const templateEl = root.querySelector<HTMLTemplateElement>('[data-ef-factoid-templates]');

  let isPrewarmed = false;
  let isMobileActive = false;
  let mobileStep = 0;
  let mobileTimer: number | undefined;

  let globeController: {
    play: () => void;
    pause: () => void;
    destroy: () => void;
  } | null = null;
  let isLoadingGlobe = false;

  // --- Mobile (< 768px): Staggered Slide-Up & Fade Cycle across 3 Factoids ---
  const clearMobileTimers = () => {
    if (mobileTimer !== undefined) {
      window.clearTimeout(mobileTimer);
      mobileTimer = undefined;
    }
  };

  const hideAllMobileFactoids = () => {
    mobileFactoids.forEach((el) => {
      el.classList.remove('opacity-100', 'translate-y-0');
      el.classList.add('opacity-0', 'translate-y-6');
    });
  };

  const showMobileFactoid = (idx: number) => {
    mobileFactoids.forEach((el, i) => {
      const active = i === idx;
      el.classList.toggle('opacity-100', active);
      el.classList.toggle('translate-y-0', active);
      el.classList.toggle('opacity-0', !active);
      el.classList.toggle('translate-y-6', !active);
    });
  };

  const runMobileCycle = () => {
    clearMobileTimers();
    if (!isMobileActive || mdMq.matches || !mobileFactoids.length) return;

    if (reducedMotionMq.matches) {
      showMobileFactoid(0);
      return;
    }

    showMobileFactoid(mobileStep);
    mobileTimer = window.setTimeout(() => {
      hideAllMobileFactoids();
      mobileTimer = window.setTimeout(() => {
        mobileStep = (mobileStep + 1) % mobileFactoids.length;
        mobileTimer = window.setTimeout(runMobileCycle, MOBILE_GAP_MS);
      }, MOBILE_EXIT_MS);
    }, MOBILE_HOLD_MS);
  };

  // --- Desktop (>= 768px): Lazy Three.js Globe Loader ---
  const showDesktopFallback = () => {
    desktopFallback?.classList.remove('hidden');
    globeMount?.classList.add('hidden');
  };

  const loadDesktopGlobe = async () => {
    if (!mdMq.matches || isLoadingGlobe || globeController) return;
    if (reducedMotionMq.matches || saveData) {
      showDesktopFallback();
      return;
    }
    if (!globeMount || !templateEl || !desktopStage) return;

    isLoadingGlobe = true;
    try {
      const { createInteractiveGlobe } = await import('./extra-features-globe');
      const factoidElements = Array.from(
        templateEl.content.cloneNode(true) instanceof DocumentFragment
          ? (templateEl.content.cloneNode(true) as DocumentFragment).children
          : [],
      ) as HTMLElement[];

      globeController = await createInteractiveGlobe({
        stage: desktopStage,
        mount: globeMount,
        factoidElements,
        onDraggingChange: (dragging) => {
          copyCol?.classList.toggle('select-none', dragging);
        },
      });
      globeMount.classList.remove('opacity-0');
      globeMount.classList.add('opacity-100');
    } catch {
      showDesktopFallback();
    } finally {
      isLoadingGlobe = false;
    }
  };

  const prewarm = () => {
    if (isPrewarmed) return;
    isPrewarmed = true;
    prewarmImages(root, mdMq.matches);
    if (mdMq.matches) {
      void loadDesktopGlobe();
    }
  };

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

    if (mobileStage) {
      const mobileObs = new IntersectionObserver(
        (entries) => {
          isMobileActive = entries.some((e) => e.isIntersecting);
          if (isMobileActive && !mdMq.matches) {
            runMobileCycle();
          } else {
            clearMobileTimers();
          }
        },
        { threshold: 0.1 },
      );
      mobileObs.observe(mobileStage);
    }

    if (desktopStage) {
      const desktopObs = new IntersectionObserver(
        (entries) => {
          const visible = entries.some((e) => e.isIntersecting);
          if (visible && mdMq.matches) {
            if (!globeController) void loadDesktopGlobe();
            globeController?.play();
          } else {
            globeController?.pause();
          }
        },
        { threshold: 0.01 },
      );
      desktopObs.observe(desktopStage);
    }
  } else {
    prewarm();
  }

  mdMq.addEventListener('change', () => {
    if (mdMq.matches) {
      clearMobileTimers();
      if (isPrewarmed && !globeController) void loadDesktopGlobe();
      globeController?.play();
    } else {
      globeController?.pause();
      if (isMobileActive) runMobileCycle();
    }
  });

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) {
      clearMobileTimers();
      showMobileFactoid(0);
      globeController?.destroy();
      globeController = null;
      showDesktopFallback();
    }
  });
}

export function initExtraFeaturesSections() {
  document.querySelectorAll<HTMLElement>('[data-ef-root]').forEach(setupExtraFeaturesSection);
}

initExtraFeaturesSections();