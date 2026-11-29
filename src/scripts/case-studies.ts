import type { VideoSource } from '../lib/media';

const initialized = new WeakSet<HTMLElement>();

function attachVideoSources(
  video: HTMLVideoElement,
  preloadMode: 'auto' | 'metadata' = 'auto',
) {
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

  video.preload = preloadMode;
  video.dataset.loaded = 'true';
  video.load();
}

function prewarmImages(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>('img[data-cs-prewarm-img]').forEach((img) => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (typeof img.decode === 'function') img.decode().catch(() => {});
  });
}

function setupCaseStudiesSection(root: HTMLElement) {
  if (initialized.has(root)) return;
  initialized.add(root);

  const reducedMotionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saveData =
    'connection' in navigator &&
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const allowAmbient = () => !reducedMotionMq.matches && !saveData;

  const sparkle = root.querySelector<HTMLElement>('[data-cs-sparkle]');
  const ambientVideo = root.querySelector<HTMLVideoElement>('[data-cs-ambient-video]');
  const prerollVideo = root.querySelector<HTMLVideoElement>('[data-cs-preroll-video]');
  const mainVideo = root.querySelector<HTMLVideoElement>('[data-cs-main-video]');
  const playBtn = root.querySelector<HTMLButtonElement>('[data-cs-play-btn]');

  let isPrewarmed = false;
  let isActive = false;
  let hasStartedMain = false;

  const reveal = (video: HTMLVideoElement) => {
    video.classList.remove('opacity-0');
    video.classList.add('opacity-100');
  };

  const hide = (video: HTMLVideoElement) => {
    video.classList.remove('opacity-100');
    video.classList.add('opacity-0');
  };

  const playAmbient = (video: HTMLVideoElement | null) => {
    if (!video || !isActive || !allowAmbient()) return;
    attachVideoSources(video, 'auto');
    if (video.readyState >= 2) {
      reveal(video);
    } else {
      video.addEventListener('playing', () => reveal(video), { once: true });
    }
    video.play().catch(() => {});
  };

  const pauseVideo = (video: HTMLVideoElement | null) => {
    if (video && !video.paused) video.pause();
  };

  const prewarm = () => {
    if (isPrewarmed) return;
    isPrewarmed = true;
    prewarmImages(root);
    if (allowAmbient()) {
      if (ambientVideo) attachVideoSources(ambientVideo, 'auto');
      if (prerollVideo) attachVideoSources(prerollVideo, 'auto');
    }
  };

  const activate = () => {
    if (isActive) return;
    isActive = true;
    prewarm();
    playAmbient(ambientVideo);
    if (!hasStartedMain) {
      playAmbient(prerollVideo);
    }
  };

  const deactivate = () => {
    if (!isActive) return;
    isActive = false;
    pauseVideo(ambientVideo);
    pauseVideo(prerollVideo);
    if (hasStartedMain) {
      pauseVideo(mainVideo);
    }
  };

  // Sparkle SVG animation observer (CSS animations start paused in global.css)
  if (sparkle && 'IntersectionObserver' in window) {
    const sparkleObs = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry || typeof entry.target.getAnimations !== 'function') return;
        for (const anim of entry.target.getAnimations({ subtree: true })) {
          if (entry.isIntersecting && !reducedMotionMq.matches) {
            anim.play();
          } else {
            anim.pause();
            anim.currentTime = 0;
          }
        }
      },
      { rootMargin: '5%' },
    );
    sparkleObs.observe(sparkle);
  }

  // Card 2: Play button -> full testimonial video with controls + captions
  if (playBtn && mainVideo) {
    const warmMainMetadata = () => {
      attachVideoSources(mainVideo, 'metadata');
    };
    playBtn.addEventListener('pointerenter', warmMainMetadata, { once: true });
    playBtn.addEventListener('focusin', warmMainMetadata, { once: true });

    playBtn.addEventListener('click', () => {
      attachVideoSources(mainVideo, 'auto');

      mainVideo.controls = true;
      mainVideo.classList.remove('pointer-events-none');
      mainVideo.removeAttribute('aria-hidden');
      mainVideo.removeAttribute('tabindex');

      const onMainPlaying = () => {
        hasStartedMain = true;
        reveal(mainVideo);
        pauseVideo(prerollVideo);
        if (prerollVideo) hide(prerollVideo);
        playBtn.classList.add('hidden');
        mainVideo.focus();
      };

      mainVideo.addEventListener('playing', onMainPlaying, { once: true });
      mainVideo.play().catch(() => {
        // Restore state if playback is blocked
        mainVideo.controls = false;
        mainVideo.classList.add('pointer-events-none');
        mainVideo.setAttribute('aria-hidden', 'true');
        mainVideo.tabIndex = -1;
      });
    });

    mainVideo.addEventListener('ended', () => {
      hasStartedMain = false;
      mainVideo.currentTime = 0;
      mainVideo.controls = false;
      hide(mainVideo);
      mainVideo.classList.add('pointer-events-none');
      mainVideo.setAttribute('aria-hidden', 'true');
      mainVideo.tabIndex = -1;

      playBtn.classList.remove('hidden');
      if (isActive && allowAmbient()) {
        playAmbient(prerollVideo);
      }
    });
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

    const activeObs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) activate();
        else deactivate();
      },
      { threshold: 0.05 },
    );
    activeObs.observe(root);
  } else {
    activate();
  }

  reducedMotionMq.addEventListener('change', () => {
    if (reducedMotionMq.matches) {
      pauseVideo(ambientVideo);
      pauseVideo(prerollVideo);
      if (ambientVideo) hide(ambientVideo);
      if (prerollVideo) hide(prerollVideo);
    } else if (isActive) {
      playAmbient(ambientVideo);
      if (!hasStartedMain) playAmbient(prerollVideo);
    }
  });
}

export function initCaseStudiesSections() {
  document.querySelectorAll<HTMLElement>('[data-cs-root]').forEach(setupCaseStudiesSection);
}

initCaseStudiesSections();