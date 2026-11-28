import type { VideoSource } from '../lib/media';
import { COMMAND_CENTER_CYCLE_STEPS } from '../data/home/experience';

const initialized = new WeakSet<HTMLElement>();

const MIN_PILL_HOLD_MS = 5000;
const SLOT_EXIT_MS = 320;
const RING_SPIN_DURATION_MS = 700;
const VIDEO_STALL_CAP_MS = 10000;
const STRETCH_FALLBACK_MS = 520;
const SM_MEDIA = '(min-width: 40rem)';
const LG_MEDIA = '(min-width: 75rem)'; // Matches global.css @media (width >= 1200px)

function parseSources(video: HTMLVideoElement): VideoSource[] {
  const raw = video.dataset.sources;
  if (!raw) return [];
  try {
    return JSON.parse(raw) as VideoSource[];
  } catch {
    return [];
  }
}

function attachVideoSources(video: HTMLVideoElement) {
  if (video.dataset.loaded === 'true') return;
  const sources = parseSources(video);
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
  const isSmUp = window.matchMedia(SM_MEDIA).matches;
  root.querySelectorAll<HTMLImageElement>('img[data-exp-prewarm-img]').forEach((img) => {
    if (img.dataset.expPrewarmImg === 'mobile' && isSmUp) return;
    if (!isSmUp && img.closest('.hidden.sm\\:block')) return;

    if (img.loading === 'lazy') {
      img.loading = 'eager';
    }
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
}

function setupExperienceSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const lgMq = window.matchMedia(LG_MEDIA);
  const saveData =
    'connection' in navigator &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const allowVideos = () => !reducedMotionMq.matches && !saveData;

  const grid = root.querySelector<HTMLElement>('[data-exp-grid]');
  const storeCard = root.querySelector<HTMLElement>('[data-exp-store-card]');
  const ccCard = root.querySelector<HTMLElement>('[data-exp-cc-card]');
  const mcCard = root.querySelector<HTMLElement>('[data-exp-mc-card]');
  const storeVideo = root.querySelector<HTMLVideoElement>('[data-exp-store-video]');

  const ccRing = root.querySelector<HTMLElement>('[data-exp-cc-ring]');
  const ccBag = root.querySelector<HTMLImageElement>('[data-exp-cc-bag]');
  const ccPills = Array.from(root.querySelectorAll<HTMLElement>('[data-exp-cc-pill]'));
  const ccSlots = Array.from(root.querySelectorAll<HTMLElement>('[data-exp-cc-slot]'));
  const ccVideos = Array.from(root.querySelectorAll<HTMLVideoElement>('[data-exp-cc-video]'));

  let isPrewarmed = false;
  let isActive = false;
  let isStoreEngaged = false;
  let isMcEngaged = false;

  let cycleStepIndex = 0;
  let spinAngleDeg = 0;
  let exitTimeout: number | undefined;
  let spinTimeout: number | undefined;
  let storeDelayTimeout: number | undefined;
  let storeTransitionCleanup: (() => void) | undefined;
  let activeCleanup: (() => void) | undefined;

  const isSiblingEngaged = () => lgMq.matches && (isStoreEngaged || isMcEngaged);

  const clearCycleTimers = () => {
    if (exitTimeout !== undefined) {
      window.clearTimeout(exitTimeout);
      exitTimeout = undefined;
    }
    if (spinTimeout !== undefined) {
      window.clearTimeout(spinTimeout);
      spinTimeout = undefined;
    }
    activeCleanup?.();
    activeCleanup = undefined;
  };

  const clearStoreDelay = () => {
    if (storeDelayTimeout !== undefined) {
      window.clearTimeout(storeDelayTimeout);
      storeDelayTimeout = undefined;
    }
    storeTransitionCleanup?.();
    storeTransitionCleanup = undefined;
  };

  const setActivePill = (activePillIndex: number) => {
    ccPills.forEach((pill, i) => {
      pill.classList.toggle('opacity-18', i !== activePillIndex);
    });
  };

  const hideAllSlots = () => {
    ccSlots.forEach((slot) => {
      slot.classList.remove('translate-y-0', 'opacity-100');
      slot.classList.add('translate-y-3.5', 'opacity-0');
    });
    ccVideos.forEach((video) => {
      if (!video.paused) video.pause();
    });
  };

  const revealStoreVideo = () => {
    if (!storeVideo) return;
    storeVideo.classList.remove('opacity-0');
    storeVideo.classList.add('opacity-100');
  };

  const playStoreVideo = () => {
    if (!storeVideo || !isActive || !allowVideos()) return;
    if (lgMq.matches && !isStoreEngaged) return;

    attachVideoSources(storeVideo);
    if (storeVideo.readyState >= 2) {
      revealStoreVideo();
    } else {
      storeVideo.addEventListener('playing', revealStoreVideo, { once: true });
    }
    storeVideo.play().catch(() => {});
  };

  const syncStoreVideoPlayback = (waitForStretch = false) => {
    if (!storeVideo) return;
    clearStoreDelay();

    const shouldPlay = isActive && allowVideos() && (!lgMq.matches || isStoreEngaged);
    if (!shouldPlay) {
      if (!storeVideo.paused) storeVideo.pause();
      return;
    }

    if (!waitForStretch || !lgMq.matches || reducedMotionMq.matches || !grid) {
      playStoreVideo();
      return;
    }

    // Wait for 500ms grid-template-columns stretch to finish so decoding doesn't stall layout
    const finish = () => {
      clearStoreDelay();
      playStoreVideo();
    };

    const onTransitionEnd = (e: TransitionEvent) => {
      if (e.target === grid && e.propertyName === 'grid-template-columns') {
        finish();
      }
    };

    grid.addEventListener('transitionend', onTransitionEnd);
    storeDelayTimeout = window.setTimeout(finish, STRETCH_FALLBACK_MS);
    storeTransitionCleanup = () => grid.removeEventListener('transitionend', onTransitionEnd);
  };

  const runCycleStep = (stepIdx: number) => {
    clearCycleTimers();
    if (!isActive || !allowVideos() || isSiblingEngaged() || !ccSlots.length) return;

    const step = COMMAND_CENTER_CYCLE_STEPS[stepIdx];
    const nextStep =
      COMMAND_CENTER_CYCLE_STEPS[(stepIdx + 1) % COMMAND_CENTER_CYCLE_STEPS.length];

    const slot = ccSlots[step.videoIndex];
    const video = ccVideos[step.videoIndex];
    const nextVideo = ccVideos[nextStep.videoIndex];
    if (!slot || !video) return;

    attachVideoSources(video);
    if (nextVideo) attachVideoSources(nextVideo);

    setActivePill(step.pillIndex);

    const slotPicture = slot.querySelector('picture');
    if (video.readyState < 2) {
      slotPicture?.classList.remove('opacity-0');
      video.classList.remove('opacity-100');
      video.classList.add('opacity-0');
    }

    slot.classList.remove('translate-y-3.5', 'opacity-0');
    slot.classList.add('translate-y-0', 'opacity-100');

    let minHoldDone = false;
    let videoDone = false;
    let advanced = false;

    const tryAdvance = () => {
      if (advanced || !minHoldDone || !videoDone) return;
      if (!isActive || !allowVideos() || isSiblingEngaged()) return;

      advanced = true;
      clearCycleTimers();
      hideAllSlots();

      exitTimeout = window.setTimeout(() => {
        if (!isActive || !allowVideos() || isSiblingEngaged()) return;

        const nextIdx = (stepIdx + 1) % COMMAND_CENTER_CYCLE_STEPS.length;
        const upcoming = COMMAND_CENTER_CYCLE_STEPS[nextIdx];
        cycleStepIndex = nextIdx;
        spinAngleDeg += upcoming.stepDeltaDeg;

        if (ccRing) {
          ccRing.classList.add('is-cycling');
          ccRing.style.setProperty('--cc-spin', `${spinAngleDeg}deg`);
        }
        setActivePill(upcoming.pillIndex);

        spinTimeout = window.setTimeout(() => {
          runCycleStep(nextIdx);
        }, RING_SPIN_DURATION_MS);
      }, SLOT_EXIT_MS);
    };

    const revealVideo = () => {
      slotPicture?.classList.add('opacity-0');
      video.classList.remove('opacity-0');
      video.classList.add('opacity-100');
      ccBag?.classList.remove('opacity-100');
      ccBag?.classList.add('opacity-0');
    };

    const onEnded = () => {
      videoDone = true;
      tryAdvance();
    };

    video.currentTime = 0;
    video.addEventListener('playing', revealVideo, { once: true });
    video.addEventListener('ended', onEnded, { once: true });

    const minHoldTimer = window.setTimeout(() => {
      minHoldDone = true;
      tryAdvance();
    }, MIN_PILL_HOLD_MS);

    const stallTimer = window.setTimeout(() => {
      minHoldDone = true;
      videoDone = true;
      tryAdvance();
    }, VIDEO_STALL_CAP_MS);

    activeCleanup = () => {
      video.removeEventListener('playing', revealVideo);
      video.removeEventListener('ended', onEnded);
      window.clearTimeout(minHoldTimer);
      window.clearTimeout(stallTimer);
    };

    video.play().catch(() => {
      videoDone = true;
    });
  };

  // Pause Card 2 animations & cycle while sibling Card 1 or Card 3 is hovered/stretched
  const syncCardStates = () => {
    if (!isActive) return;

    storeCard?.classList.remove('is-offscreen');
    mcCard?.classList.remove('is-offscreen');

    if (isSiblingEngaged()) {
      ccCard?.classList.add('is-offscreen');
      clearCycleTimers();
      ccVideos.forEach((v) => {
        if (!v.paused) v.pause();
      });
    } else {
      ccCard?.classList.remove('is-offscreen');
      if (allowVideos() && !activeCleanup && !exitTimeout && !spinTimeout) {
        runCycleStep(cycleStepIndex);
      }
    }
  };

  if (storeCard) {
    storeCard.addEventListener('mouseenter', () => {
      isStoreEngaged = true;
      syncCardStates();
      syncStoreVideoPlayback(true);
    });
    storeCard.addEventListener('mouseleave', () => {
      isStoreEngaged = false;
      syncStoreVideoPlayback(false);
      syncCardStates();
    });
    storeCard.addEventListener('focusin', () => {
      isStoreEngaged = true;
      syncCardStates();
      syncStoreVideoPlayback(true);
    });
    storeCard.addEventListener('focusout', (e) => {
      if (!storeCard.contains(e.relatedTarget as Node | null)) {
        isStoreEngaged = false;
        syncStoreVideoPlayback(false);
        syncCardStates();
      }
    });
  }

  if (mcCard) {
    mcCard.addEventListener('mouseenter', () => {
      isMcEngaged = true;
      syncCardStates();
    });
    mcCard.addEventListener('mouseleave', () => {
      isMcEngaged = false;
      syncCardStates();
    });
    mcCard.addEventListener('focusin', () => {
      isMcEngaged = true;
      syncCardStates();
    });
    mcCard.addEventListener('focusout', (e) => {
      if (!mcCard.contains(e.relatedTarget as Node | null)) {
        isMcEngaged = false;
        syncCardStates();
      }
    });
  }

  const prewarm = () => {
    if (isPrewarmed) return;
    isPrewarmed = true;
    prewarmImages(root);

    if (!allowVideos()) return;
    if (storeVideo) attachVideoSources(storeVideo);
    if (ccVideos[0]) attachVideoSources(ccVideos[0]);
  };

  const activate = () => {
    if (isActive) return;
    isActive = true;
    prewarm();

    syncCardStates();
    syncStoreVideoPlayback(false);
  };

  const deactivate = () => {
    if (!isActive) return;
    isActive = false;

    clearStoreDelay();
    clearCycleTimers();
    hideAllSlots();
    storeCard?.classList.add('is-offscreen');
    ccCard?.classList.add('is-offscreen');
    mcCard?.classList.add('is-offscreen');
    syncStoreVideoPlayback(false);
  };

  if ('IntersectionObserver' in window) {
    const prewarmObserver = new IntersectionObserver(
      (entries, obs) => {
        if (entries.some((e) => e.isIntersecting)) {
          obs.disconnect();
          prewarm();
        }
      },
      { rootMargin: '800px 0px' },
    );
    prewarmObserver.observe(root);

    const activeObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          activate();
        } else {
          deactivate();
        }
      },
      { threshold: 0.05 },
    );
    activeObserver.observe(root);
  } else {
    activate();
  }

  lgMq.addEventListener('change', () => {
    syncCardStates();
    syncStoreVideoPlayback(false);
  });

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) {
      clearCycleTimers();
      hideAllSlots();
      ccBag?.classList.remove('opacity-0');
      ccBag?.classList.add('opacity-100');
      syncStoreVideoPlayback(false);
    } else if (isActive) {
      activate();
    }
  });
}

export function initExperienceSections() {
  document.querySelectorAll<HTMLElement>('[data-exp-root]').forEach(setupExperienceSection);
}

initExperienceSections();