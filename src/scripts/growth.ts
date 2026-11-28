import type { VideoSource } from '../lib/media';

interface ClientCountry {
  emoji: string;
  buttonText: string;
  pillPrice: string;
}

const initialized = new WeakSet<HTMLElement>();

const FLAG_CYCLE_MS = 5000;
const PILL_TEXT_DELAY_MS = 500;
const VIDEO_EXIT_HOLD_MS = 1000;
const PIN_WAVE_DELAY_MS = 2000;
const SM_MEDIA = '(min-width: 40rem)';

function attachVideoSources(video: HTMLVideoElement) {
  if (video.dataset.loaded === 'true') return;
  let sources: VideoSource[] = [];
  try {
    sources = JSON.parse(video.dataset.sources ?? '[]') as VideoSource[];
  } catch {
    return;
  }
  if (!sources.length) return;

  for (const { src, type } of sources) {
    const source = document.createElement('source');
    source.src = src;
    source.type = type;
    video.appendChild(source);
  }
  video.preload = 'auto';
  video.dataset.loaded = 'true';
  video.load();
}

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-growth-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupGrowthSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smMq = window.matchMedia(SM_MEDIA);
  const saveData =
    'connection' in navigator &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const allowMotion = () => !reducedMotionMq.matches;
  const allowVideo = () => allowMotion() && !saveData;

  const countries = JSON.parse(root.dataset.growthCountries ?? '[]') as ClientCountry[];
  const initialIndex = Number(root.dataset.growthInitialIndex ?? 11);
  const hasVideo = root.dataset.growthHasVideo === 'true';
  const totalFlags = countries.length;

  const flagsViewport = root.querySelector<HTMLElement>('[data-growth-flags-viewport]');
  const flagsTrack = root.querySelector<HTMLElement>('[data-growth-flags-track]');
  const flagItems = Array.from(root.querySelectorAll<HTMLElement>('[data-growth-flag-item]'));
  const flagButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-growth-flag-btn]'));

  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-growth-card]'));
  const pills = Array.from(root.querySelectorAll<HTMLElement>('[data-growth-pill]'));
  const totalCards = cards.length;

  const checkoutWindow = root.querySelector<HTMLElement>('[data-growth-window]');
  const windowVideo = root.querySelector<HTMLVideoElement>('[data-growth-video]');
  const windowPoster = checkoutWindow?.querySelector('picture');
  const pins = Array.from(root.querySelectorAll<HTMLElement>('[data-growth-pin]'));

  let virtualFlagIndex = initialIndex;
  let activeFlagIndex = initialIndex;
  let activeCardIndex = 0;
  let isPrewarmed = false;
  let isActive = false;
  let hasPulseStarted = false;

  let flagTimer: number | undefined;
  let pillTextTimer: number | undefined;
  let pinTimer: number | undefined;
  let videoRestartTimer: number | undefined;
  let videoEndedCleanup: (() => void) | undefined;

  let dragOffset = 0;

  const normalizeIndex = (idx: number) => ((idx % totalFlags) + totalFlags) % totalFlags;

  const getCarouselMetrics = () => {
    if (!flagsViewport || !flagItems.length) {
      return {
        isVertical: false,
        viewportSize: 0,
        item0Center: 0,
        itemStep: 0,
        totalSize: 0,
      };
    }
    const isVertical = smMq.matches;
    const first = flagItems[0];
    const second = flagItems[1];

    // Measure actual DOM offsets so vertical margin collapse on `sm:block` is accounted for
    const item0Center = isVertical
      ? first.offsetTop + first.offsetHeight / 2
      : first.offsetLeft + first.offsetWidth / 2;

    const itemStep = second
      ? isVertical
        ? second.offsetTop - first.offsetTop
        : second.offsetLeft - first.offsetLeft
      : isVertical
        ? first.offsetHeight
        : first.offsetWidth;

    const viewportSize = isVertical ? flagsViewport.clientHeight : flagsViewport.clientWidth;

    return {
      isVertical,
      viewportSize,
      item0Center,
      itemStep,
      totalSize: itemStep * flagItems.length,
    };
  };

  const renderFlagCarousel = (animate = true, extraDragPx = 0) => {
    if (!flagsTrack) return;
    const { isVertical, viewportSize, item0Center, itemStep, totalSize } = getCarouselMetrics();
    if (!itemStep || !totalSize) return;

    const virtualPosition = item0Center + virtualFlagIndex * itemStep - extraDragPx;
    const baseOffset = viewportSize / 2 - virtualPosition;

    flagsTrack.style.transition =
      animate && allowMotion() ? 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
    flagsTrack.style.transform = isVertical
      ? `translate3d(0px, ${baseOffset}px, 0px)`
      : `translate3d(${baseOffset}px, 0px, 0px)`;

    const continuousFloatIndex = virtualFlagIndex - extraDragPx / itemStep;
    flagItems.forEach((item, idx) => {
      const wrapCycles = Math.round((continuousFloatIndex - idx) / totalFlags);
      const shift = wrapCycles * totalSize;
      item.style.transform = isVertical
        ? `translate3d(0px, ${shift}px, 0px)`
        : `translate3d(${shift}px, 0px, 0px)`;
    });
  };

  const updateFlagStyles = () => {
    if (activeFlagIndex !== initialIndex) hasPulseStarted = false;
    const pulseTarget = (activeFlagIndex + 1) % totalFlags;

    flagButtons.forEach((btn, idx) => {
      const isSelected = idx === activeFlagIndex;
      const img = btn.querySelector('img');
      btn.classList.toggle('bg-white/50', isSelected);
      btn.classList.toggle('bg-white/10', !isSelected);
      btn.classList.toggle('cursor-pointer', !isSelected);
      btn.classList.toggle('flag-item-transition', !isSelected);
      btn.classList.toggle('flag-pulse-animation', hasPulseStarted && idx === pulseTarget);
      if (img) {
        img.classList.toggle('opacity-100', isSelected);
        img.classList.toggle('opacity-60', !isSelected);
      }
    });
  };

  const updateCardsAndPills = (country: ClientCountry, animateCardSwap: boolean) => {
    if (animateCardSwap) {
      activeCardIndex = (activeCardIndex + 1) % totalCards;
    }

    cards.forEach((card, idx) => {
      const isLeft = idx === activeCardIndex;
      const isHero = idx === (activeCardIndex + 1) % totalCards;
      const isRight = idx === (activeCardIndex + 2) % totalCards;
      const visible = isLeft || isHero || isRight;

      card.classList.toggle('card-left', isLeft);
      card.classList.toggle('card-hero', isHero);
      card.classList.toggle('card-right', isRight);
      card.classList.toggle('z-20', isLeft);
      card.classList.toggle('z-30', isHero);
      card.classList.toggle('z-10', isRight);
      card.classList.toggle('z-0', !visible);
      card.classList.toggle('opacity-100', visible);
      card.classList.toggle('opacity-0', !visible);

      const btnSpan = card.querySelector<HTMLElement>('[data-growth-card-btn-label]');
      if (btnSpan) btnSpan.textContent = country.buttonText;
    });

    pills.forEach((pill, idx) => {
      const isHero = idx === (activeCardIndex + 1) % totalCards;
      pill.classList.toggle('translate-y-0', isHero);
      pill.classList.toggle('opacity-100', isHero);
      pill.classList.toggle('delay-500', isHero);
      pill.classList.toggle('duration-1000', isHero);
      pill.classList.toggle('translate-y-10', !isHero);
      pill.classList.toggle('opacity-0', !isHero);
      pill.classList.toggle('duration-500', !isHero);
    });

    if (pillTextTimer !== undefined) window.clearTimeout(pillTextTimer);
    pillTextTimer = window.setTimeout(() => {
      pills.forEach((pill) => {
        const emojiEl = pill.querySelector<HTMLElement>('[data-growth-pill-emoji]');
        const priceEl = pill.querySelector<HTMLElement>('[data-growth-pill-price]');
        if (emojiEl) emojiEl.textContent = country.emoji;
        if (priceEl) priceEl.textContent = country.pillPrice;
      });
    }, PILL_TEXT_DELAY_MS);
  };

  const setVirtualFlag = (nextVirtualIdx: number, advanceCards = true) => {
    const nextActive = normalizeIndex(nextVirtualIdx);
    const changed = nextActive !== activeFlagIndex || nextVirtualIdx !== virtualFlagIndex;

    virtualFlagIndex = nextVirtualIdx;
    activeFlagIndex = nextActive;

    if (!changed) {
      renderFlagCarousel(true);
      return;
    }

    updateFlagStyles();
    renderFlagCarousel(true);
    updateCardsAndPills(countries[activeFlagIndex], advanceCards);
  };

  const stopFlagTimer = () => {
    if (flagTimer !== undefined) {
      window.clearTimeout(flagTimer);
      flagTimer = undefined;
    }
  };

  const scheduleFlagCycle = () => {
    stopFlagTimer();
    if (!isActive || !allowMotion()) return;
    flagTimer = window.setTimeout(() => {
      setVirtualFlag(virtualFlagIndex + 1, true);
      scheduleFlagCycle();
    }, FLAG_CYCLE_MS);
  };

  flagButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const nearestCycle = Math.round((virtualFlagIndex - idx) / totalFlags);
      const targetVirtual = idx + nearestCycle * totalFlags;
      setVirtualFlag(targetVirtual, targetVirtual !== virtualFlagIndex);
      scheduleFlagCycle();
    });
  });

  if (flagsViewport) {
    let pointerId: number | null = null;
    let startPos = 0;

    flagsViewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      pointerId = e.pointerId;
      startPos = smMq.matches ? e.clientY : e.clientX;
      dragOffset = 0;
      stopFlagTimer();
    });

    flagsViewport.addEventListener('pointermove', (e) => {
      if (pointerId !== e.pointerId) return;
      const cur = smMq.matches ? e.clientY : e.clientX;
      dragOffset = cur - startPos;
      renderFlagCarousel(false, dragOffset);
    });

    const finishDrag = (e: PointerEvent) => {
      if (pointerId !== e.pointerId) return;
      pointerId = null;
      const { itemStep } = getCarouselMetrics();
      if (itemStep && Math.abs(dragOffset) > 10) {
        const stepsMoved = Math.round(-dragOffset / itemStep);
        setVirtualFlag(virtualFlagIndex + stepsMoved, stepsMoved !== 0);
      } else {
        renderFlagCarousel(true);
      }
      dragOffset = 0;
      scheduleFlagCycle();
    };

    flagsViewport.addEventListener('pointerup', finishDrag);
    flagsViewport.addEventListener('pointercancel', finishDrag);
  }

  // --- Checkout Window & Map Pins Choreography ---
  const showCheckoutWindow = () => {
    checkoutWindow?.classList.remove('opacity-0', 'motion-safe:translate-y-10');
    checkoutWindow?.classList.add('opacity-100', 'motion-safe:translate-y-0');
  };

  const hideCheckoutWindow = () => {
    checkoutWindow?.classList.remove('opacity-100', 'motion-safe:translate-y-0');
    checkoutWindow?.classList.add('opacity-0', 'motion-safe:translate-y-10');
  };

  const resetPins = () => {
    if (pinTimer !== undefined) {
      window.clearTimeout(pinTimer);
      pinTimer = undefined;
    }
    pins.forEach((pin) => {
      pin.classList.remove('opacity-100');
      pin.classList.add('opacity-0');
      const halo = pin.querySelector('[data-growth-pin-halo]');
      const dot = pin.querySelector('[data-growth-pin-dot]');
      const label = pin.querySelector('[data-growth-pin-label]');
      halo?.classList.remove('w-3.5', 'lg:w-5', 'xl:w-6');
      halo?.classList.add('w-1', 'lg:w-1.5', 'xl:w-2');
      dot?.classList.remove('opacity-100');
      dot?.classList.add('opacity-0');
      label?.classList.remove('opacity-0', 'translate-x-4');
      label?.classList.add('opacity-100', 'translate-x-0', 'sr-only');
    });
  };

  const revealWave = (waveIdx: number) => {
    pins
      .filter((p) => Number(p.dataset.growthPinWave) === waveIdx)
      .forEach((pin) => {
        pin.classList.remove('opacity-0');
        pin.classList.add('opacity-100');
        const halo = pin.querySelector('[data-growth-pin-halo]');
        const dot = pin.querySelector('[data-growth-pin-dot]');
        const label = pin.querySelector('[data-growth-pin-label]');
        halo?.classList.remove('w-1', 'lg:w-1.5', 'xl:w-2');
        halo?.classList.add('w-3.5', 'lg:w-5', 'xl:w-6');
        dot?.classList.remove('opacity-0');
        dot?.classList.add('opacity-100');
        if (label) {
          label.classList.remove('sr-only', 'opacity-0', 'translate-x-4');
          label.classList.add('opacity-100', 'translate-x-0');
          requestAnimationFrame(() => {
            label.classList.remove('opacity-100', 'translate-x-0');
            label.classList.add('opacity-0', 'translate-x-4');
          });
          label.addEventListener(
            'transitionend',
            () => {
              label.classList.add('sr-only');
            },
            { once: true },
          );
        }
      });
  };

  const runMapPinSequence = () => {
    resetPins();
    if (!isActive || !allowMotion()) return;

    let wave = -1;
    const nextWave = () => {
      if (!isActive || !allowMotion()) return;
      wave += 1;
      if (wave < 3) {
        revealWave(wave);
        pinTimer = window.setTimeout(nextWave, PIN_WAVE_DELAY_MS);
      } else {
        pinTimer = window.setTimeout(() => {
          resetPins();
          startWindowCycle();
        }, PIN_WAVE_DELAY_MS);
      }
    };

    pinTimer = window.setTimeout(nextWave, PIN_WAVE_DELAY_MS / 2);
  };

  const stopWindowCycle = () => {
    if (videoRestartTimer !== undefined) {
      window.clearTimeout(videoRestartTimer);
      videoRestartTimer = undefined;
    }
    videoEndedCleanup?.();
    videoEndedCleanup = undefined;
    if (windowVideo && !windowVideo.paused) windowVideo.pause();
  };

  const startWindowCycle = () => {
    stopWindowCycle();
    if (!isActive) return;

    if (!hasVideo || !windowVideo || !allowVideo()) {
      showCheckoutWindow();
      return;
    }

    resetPins();
    attachVideoSources(windowVideo);
    if (windowVideo.readyState < 2) {
      windowPoster?.classList.remove('opacity-0');
      windowVideo.classList.remove('opacity-100');
      windowVideo.classList.add('opacity-0');
    }

    showCheckoutWindow();

    const onPlaying = () => {
      windowPoster?.classList.add('opacity-0');
      windowVideo.classList.remove('opacity-0');
      windowVideo.classList.add('opacity-100');
    };

    const onEnded = () => {
      hideCheckoutWindow();
      runMapPinSequence();
      videoRestartTimer = window.setTimeout(() => {}, VIDEO_EXIT_HOLD_MS);
    };

    windowVideo.currentTime = 0;
    windowVideo.addEventListener('playing', onPlaying, { once: true });
    windowVideo.addEventListener('ended', onEnded, { once: true });
    videoEndedCleanup = () => {
      windowVideo.removeEventListener('playing', onPlaying);
      windowVideo.removeEventListener('ended', onEnded);
    };

    windowVideo.play().catch(() => {
      showCheckoutWindow();
    });
  };

  const prewarm = () => {
    if (isPrewarmed) return;
    isPrewarmed = true;
    prewarmImages(root);
    if (hasVideo && windowVideo && allowVideo()) {
      attachVideoSources(windowVideo);
    }
  };

  const activate = () => {
    if (isActive) return;
    isActive = true;
    prewarm();
    hasPulseStarted = allowMotion();
    updateFlagStyles();
    renderFlagCarousel(false);
    scheduleFlagCycle();
    startWindowCycle();
  };

  const deactivate = () => {
    if (!isActive) return;
    isActive = false;
    stopFlagTimer();
    stopWindowCycle();
    resetPins();
  };

  renderFlagCarousel(false);
  window.addEventListener('resize', () => renderFlagCarousel(false));
  smMq.addEventListener('change', () => renderFlagCarousel(false));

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

    const activeObs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) activate();
        else deactivate();
      },
      { threshold: 0.25 },
    );
    activeObs.observe(root);
  } else {
    activate();
  }

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) {
      stopFlagTimer();
      stopWindowCycle();
      resetPins();
      showCheckoutWindow();
    } else if (isActive) {
      scheduleFlagCycle();
      startWindowCycle();
    }
  });
}

export function initGrowthSections() {
  document.querySelectorAll<HTMLElement>('[data-growth-root]').forEach(setupGrowthSection);
}

initGrowthSections();