import type { ImageMetadata } from 'astro';
import type { VideoSource } from '../../lib/media';
import type { Locale, RouteKey } from '../routes';

import expBgFull from '../../assets/media/experience/exp-bg-full.webp';
import expBg1 from '../../assets/media/experience/exp-bg-1.jpg';
import expBg2 from '../../assets/media/experience/exp-bg-2.jpg';
import expBg3 from '../../assets/media/experience/exp-bg-3.jpg';
import exp1Poster from '../../assets/media/experience/exp-1-poster.webp';
import exp21Poster from '../../assets/media/experience/exp-2-1-poster.png';
import exp22Poster from '../../assets/media/experience/exp-2-2-poster.png';
import exp23Poster from '../../assets/media/experience/exp-2-3-poster.png';
import exp24Poster from '../../assets/media/experience/exp-2-4-poster.png';
import bagLogo from '../../assets/media/experience/shopify-logo-shopping-bag-full-color.svg';

import logoAmazon from '../../assets/media/experience/exp-logo-amazon.png';
import logoCopilot from '../../assets/media/experience/exp-logo-copilot.png';
import logoEbay from '../../assets/media/experience/exp-logo-ebay.png';
import logoGoogle from '../../assets/media/experience/exp-logo-google.png';
import logoGpt from '../../assets/media/experience/exp-logo-gpt.png';
import logoInstagram from '../../assets/media/experience/exp-logo-instagram.png';
import logoPinterest from '../../assets/media/experience/exp-logo-pinterest.png';
import logoRoblox from '../../assets/media/experience/exp-logo-roblox.png';
import logoShop from '../../assets/media/experience/exp-logo-shop.png';
import logoTiktok from '../../assets/media/experience/exp-logo-tiktok.png';
import logoWalmart from '../../assets/media/experience/exp-logo-walmart.png';

export const EXPERIENCE_BAND_IMAGE = expBgFull;
export const EXPERIENCE_MOBILE_BG = {
  store: expBg1,
  commandCenter: expBg2,
  multichannel: expBg3,
} as const;

export const EXPERIENCE_BAG_LOGO = bagLogo;
export const EXPERIENCE_STORE_POSTER = exp1Poster;

/**
 * Safari picks MP4 HEVC (`hvc1`) with alpha; Chromium/Firefox reject `hvc1`
 * and pick WebM VP9 (`vp9`) with alpha. Order preserved from Shopify.
 */
export const EXPERIENCE_STORE_VIDEO: VideoSource[] = [
  { src: '/media/experience/exp-1.webm', type: 'video/webm' },
  { src: '/media/experience/exp-1.mp4', type: 'video/mp4' },
];

export interface CommandCenterPill {
  id: 'payments' | 'shipping' | 'customers' | 'retail' | 'inventory' | 'catalog';
  angleDeg: number;
  label: Record<Locale, string>;
  videoIndex?: number;
  poster?: ImageMetadata;
  sources?: VideoSource[];
}

export const COMMAND_CENTER_PILLS: CommandCenterPill[] = [
  {
    id: 'payments',
    angleDeg: 0,
    label: { en: 'Payments', pl: 'Płatności' },
    videoIndex: 0,
    poster: exp21Poster,
    sources: [
      { src: '/media/experience/exp-2-1.mp4', type: 'video/mp4; codecs="hvc1"' },
      { src: '/media/experience/exp-2-1.webm', type: 'video/webm; codecs="vp9"' },
    ],
  },
  {
    id: 'shipping',
    angleDeg: -60,
    label: { en: 'Shipping', pl: 'Wysyłka' },
    videoIndex: 1,
    poster: exp22Poster,
    sources: [
      { src: '/media/experience/exp-2-2.mp4', type: 'video/mp4; codecs="hvc1"' },
      { src: '/media/experience/exp-2-2.webm', type: 'video/webm; codecs="vp9"' },
    ],
  },
  {
    id: 'customers',
    angleDeg: -120,
    label: { en: 'Customers', pl: 'Klienci' },
  },
  {
    id: 'retail',
    angleDeg: -180,
    label: { en: 'Retail', pl: 'Sprzedaż detaliczna' },
    videoIndex: 2,
    poster: exp23Poster,
    sources: [
      { src: '/media/experience/exp-2-3.mp4', type: 'video/mp4; codecs="hvc1"' },
      { src: '/media/experience/exp-2-3.webm', type: 'video/webm; codecs="vp9"' },
    ],
  },
  {
    id: 'inventory',
    angleDeg: -240,
    label: { en: 'Inventory', pl: 'Zapasy' },
    videoIndex: 3,
    poster: exp24Poster,
    sources: [
      { src: '/media/experience/exp-2-4.mp4', type: 'video/mp4; codecs="hvc1"' },
      { src: '/media/experience/exp-2-4.webm', type: 'video/webm; codecs="vp9"' },
    ],
  },
  {
    id: 'catalog',
    angleDeg: -300,
    label: { en: 'Catalog', pl: 'Katalog' },
  },
];

/**
 * Step deltas rotate clockwise without rewinding:
 * 0deg (payments) -> +60 -> 60deg (shipping) -> +120 -> 180deg (retail)
 * -> +60 -> 240deg (inventory) -> +120 -> 360deg (payments) ...
 */
export const COMMAND_CENTER_CYCLE_STEPS = [
  { pillIndex: 0, videoIndex: 0, stepDeltaDeg: 120 },
  { pillIndex: 1, videoIndex: 1, stepDeltaDeg: 60 },
  { pillIndex: 3, videoIndex: 2, stepDeltaDeg: 120 },
  { pillIndex: 4, videoIndex: 3, stepDeltaDeg: 60 },
] as const;

export const CHANNEL_LOGOS = {
  amazon: logoAmazon,
  copilot: logoCopilot,
  ebay: logoEbay,
  google: logoGoogle,
  gpt: logoGpt,
  instagram: logoInstagram,
  pinterest: logoPinterest,
  roblox: logoRoblox,
  shop: logoShop,
  tiktok: logoTiktok,
  walmart: logoWalmart,
} as const satisfies Record<string, ImageMetadata>;

export type ChannelLogoKey = keyof typeof CHANNEL_LOGOS;

export interface OrbitGhostTile {
  angleDeg: number;
  ringScale: number;
  size: 'sm' | 'lg';
}

export interface OrbitLogoTile {
  angleDeg: number;
  ringScale: number;
  logo: ChannelLogoKey;
  glowDelay?: string;
  shopPurple?: boolean;
}

const RING_SCALES = [1.0026, 1.2817, 1.5711, 1.8708] as const;
const RING_STAGGERS = [0, 30, 15, 45] as const;
const STEP_ANGLES = [-150, -90, -30, 30, 90, 150] as const;

const RING_LOGO_SEQUENCE: ChannelLogoKey[][] = [
  ['instagram', 'tiktok', 'gpt', 'google', 'amazon', 'pinterest'],
  ['amazon', 'shop', 'ebay', 'copilot', 'tiktok', 'walmart'],
  ['roblox', 'gpt', 'walmart', 'pinterest', 'ebay', 'instagram'],
  ['shop', 'google', 'copilot', 'roblox', 'shop', 'amazon'],
];

export const ORBIT_GHOST_TILES: OrbitGhostTile[] = RING_SCALES.flatMap((ringScale, ringIdx) =>
  STEP_ANGLES.map((baseAngle, slotIdx) => ({
    angleDeg: baseAngle + RING_STAGGERS[ringIdx] + 30,
    ringScale,
    size: (ringIdx + slotIdx) % 2 === 0 ? 'sm' : 'lg',
  })),
);

export const ORBIT_LOGO_TILES: OrbitLogoTile[] = RING_SCALES.flatMap((ringScale, ringIdx) =>
  STEP_ANGLES.map((baseAngle, slotIdx) => {
    const logo = RING_LOGO_SEQUENCE[ringIdx][slotIdx];
    const glowSlot =
      (ringIdx === 0 && slotIdx === 4) ||
      (ringIdx === 1 && slotIdx === 0) ||
      (ringIdx === 2 && slotIdx === 1) ||
      (ringIdx === 3 && slotIdx === 2);

    return {
      angleDeg: baseAngle + RING_STAGGERS[ringIdx],
      ringScale,
      logo,
      shopPurple: logo === 'shop',
      ...(glowSlot ? { glowDelay: `-${((ringIdx * 0.9 + slotIdx * 0.35) % 3.5).toFixed(2)}s` } : {}),
    };
  }),
);

export interface ExperienceCopy {
  headingLine1: string;
  headingLine2: string;
  storeTitle: string;
  storeLinkLabel: string;
  storeTextAfter: string;
  commandTitle: string;
  commandLinks: { key: RouteKey; label: string }[];
  commandTextAfter: string;
  channelsTitle: string;
  channelsTextBefore: string;
  channelsLinkLabel: string;
  channelsTextAfter: string;
}

export const EXPERIENCE_COPY: Record<Locale, ExperienceCopy> = {
  en: {
    headingLine1: 'Show up everywhere.',
    headingLine2: 'Without going anywhere.',
    storeTitle: 'Get a store that’s built to\u00A0sell',
    storeLinkLabel: 'Build your online store',
    storeTextAfter: ' instantly with AI. Or use prebuilt themes.',
    commandTitle: 'Control everything in one\u00A0place',
    commandLinks: [
      { key: 'payments', label: 'Payments' },
      { key: 'orders', label: 'Fulfillment' },
      { key: 'pos', label: 'Retail' },
    ],
    commandTextAfter: '. Run it all from one central command center.',
    channelsTitle: 'Sell on every\u00A0channel',
    channelsTextBefore: 'Put your products where shoppers ',
    channelsLinkLabel: 'scroll, search, and shop',
    channelsTextAfter: '.',
  },
  pl: {
    headingLine1: 'Bądź wszędzie.',
    headingLine2: 'Nie ruszając się z miejsca.',
    storeTitle: 'Zyskaj sklep stworzony do sprzedaży',
    storeLinkLabel: 'Zbuduj sklep online',
    storeTextAfter: ' błyskawicznie dzięki AI. Albo skorzystaj z gotowych szablonów.',
    commandTitle: 'Zarządzaj wszystkim z jednego miejsca',
    commandLinks: [
      { key: 'payments', label: 'Płatności' },
      { key: 'orders', label: 'realizacja zamówień' },
      { key: 'pos', label: 'sprzedaż detaliczna' },
    ],
    commandTextAfter: '. Zarządzaj wszystkim z jednego centrum dowodzenia.',
    channelsTitle: 'Sprzedawaj w każdym kanale',
    channelsTextBefore: 'Pokaż produkty tam, gdzie klienci ',
    channelsLinkLabel: 'przeglądają, szukają i kupują',
    channelsTextAfter: '.',
  },
};