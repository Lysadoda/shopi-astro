import type { VideoSource } from '../../lib/media';
import type { Locale } from '../routes';

import csVid1Poster from '../../assets/media/case-studies/cs-vid-1-poster.png';
import csVid1StaticPl from '../../assets/media/case-studies/cs-vid-1-static-pl.png';
import csVid21Poster from '../../assets/media/case-studies/cs-vid-2-1-poster.png';

export const CS_VID_1_POSTER = csVid1Poster;
export const CS_VID_1_STATIC_PL = csVid1StaticPl;
export const CS_VID_2_PREROLL_POSTER = csVid21Poster;

export const CS_VID_1_SOURCES: VideoSource[] = [
  { src: '/media/case-studies/cs-vid-1.webm', type: 'video/webm' },
  { src: '/media/case-studies/cs-vid-1.mp4', type: 'video/mp4' },
];

export const CS_VID_2_PREROLL_SOURCES: VideoSource[] = [
  { src: '/media/case-studies/cs-vid-2-1.webm', type: 'video/webm' },
  { src: '/media/case-studies/cs-vid-2-1.mp4', type: 'video/mp4' },
];

export const CS_VID_2_MAIN_SOURCES: VideoSource[] = [
  { src: '/media/case-studies/cs-vid-2-2.webm', type: 'video/webm' },
  { src: '/media/case-studies/cs-vid-2-2.mp4', type: 'video/mp4' },
];

export interface CaseStudiesCaptionTrack {
  src: string;
  srclang: Locale;
  label: string;
}

export const CS_CAPTIONS: Record<Locale, CaseStudiesCaptionTrack[]> = {
  en: [{ src: '/media/case-studies/cs-vid-2-2-en.vtt', srclang: 'en', label: 'English' }],
  pl: [
    { src: '/media/case-studies/cs-vid-2-2-pl.vtt', srclang: 'pl', label: 'Polski' },
    { src: '/media/case-studies/cs-vid-2-2-en.vtt', srclang: 'en', label: 'English' },
  ],
};

export interface CaseStudiesCopy {
  heading: string;
  sidekickTitle: string;
  sidekickBeforeLink: string;
  sidekickLinkLabel: string;
  sidekickAfterLink: string;
  testimonialTitle: string;
  testimonialBody: string;
  playButtonAriaLabel: string;
}

export const CASE_STUDIES_COPY: Record<Locale, CaseStudiesCopy> = {
  en: {
    heading: 'Meet your secret weapon,\u00A0Sidekick',
    sidekickTitle: 'Your very own commerce AI',
    sidekickBeforeLink: 'Spot opportunities for growth and automate tedious tasks with ',
    sidekickLinkLabel: 'Sidekick',
    sidekickAfterLink: '. Built right into your Shopify admin.',
    testimonialTitle: 'What winning looks like',
    testimonialBody: 'Hear how brands use Sidekick to build faster and smarter.',
    playButtonAriaLabel: 'Play testimonial video',
  },
  pl: {
    heading: 'Poznaj swoją tajną broń — Sidekick',
    sidekickTitle: 'Twoja osobista sztuczna inteligencja dla e-commerce',
    sidekickBeforeLink:
      'Wychwytuj szanse na rozwój i automatyzuj żmudne zadania dzięki asystentowi ',
    sidekickLinkLabel: 'Sidekick',
    sidekickAfterLink: ', który jest bezpośrednio wbudowany w Twój panel administracyjny Shopify.',
    testimonialTitle: 'Tak wygląda sukces',
    testimonialBody:
      'Posłuchaj, jak marki wykorzystują asystenta Sidekick, aby rozwijać biznes szybciej i mądrzej.',
    playButtonAriaLabel: 'Odtwórz wideo z opinią',
  },
};