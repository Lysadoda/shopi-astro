import type { ImageMetadata } from 'astro';
import type { VideoSource } from '../../lib/media';
import type { Locale } from '../routes';
// TODO check \u00A0
import card1Img from '../../assets/media/growth/card-1.jpg';
import card2Img from '../../assets/media/growth/card-2.jpg';
import card3Img from '../../assets/media/growth/card-3.jpg';
import card4Img from '../../assets/media/growth/card-4.jpg';
import card5Img from '../../assets/media/growth/card-5.jpg';
import card6Img from '../../assets/media/growth/card-6.jpg';
import mapImage from '../../assets/media/growth/left-image.png';
import plWindowImg from '../../assets/media/growth/left-novid-pl.png';
import vidPosterImg from '../../assets/media/growth/left-vid-poster.jpg';

import flagAt from '../../assets/media/flags/at.png';
import flagAu from '../../assets/media/flags/au.png';
import flagBe from '../../assets/media/flags/be.png';
import flagBr from '../../assets/media/flags/br.png';
import flagCa from '../../assets/media/flags/ca.png';
import flagDe from '../../assets/media/flags/de.png';
import flagEs from '../../assets/media/flags/es.png';
import flagFr from '../../assets/media/flags/fr.png';
import flagGb from '../../assets/media/flags/gb.png';
import flagIt from '../../assets/media/flags/it.png';
import flagJp from '../../assets/media/flags/jp.png';
import flagMx from '../../assets/media/flags/mx.png';
import flagUs from '../../assets/media/flags/us.png';

export interface GrowthCountry {
  code: string;
  emoji: string;
  flag: ImageMetadata;
  name: Record<Locale, string>;
  buttonText: string;
  pillPrice: Record<Locale, string>;
}

export const INITIAL_FLAG_INDEX = 11; // US

export const GROWTH_CARDS: ImageMetadata[] = [
  card1Img,
  card2Img,
  card3Img,
  card4Img,
  card5Img,
  card6Img,
];

export const GROWTH_MAP_IMAGE = mapImage;
export const GROWTH_PL_WINDOW_IMAGE = plWindowImg;
export const GROWTH_VIDEO_POSTER = vidPosterImg;

export const GROWTH_VIDEO_SOURCES: VideoSource[] = [
  { src: '/media/growth/left-vid.webm', type: 'video/webm' },
  { src: '/media/growth/left-vid.mp4', type: 'video/mp4' },
];

export const GROWTH_COUNTRIES: GrowthCountry[] = [
  {
    code: 'AU',
    emoji: '🇦🇺',
    flag: flagAu,
    name: { en: 'Australia', pl: 'Australia' },
    buttonText: 'Buy now',
    pillPrice: { en: 'A$125.00', pl: '125,00\u00A0AUD' },
  },
  {
    code: 'AT',
    emoji: '🇦🇹',
    flag: flagAt,
    name: { en: 'Austria', pl: 'Austria' },
    buttonText: 'Jetzt zum Checkout',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'BR',
    emoji: '🇧🇷',
    flag: flagBr,
    name: { en: 'Brazil', pl: 'Brazylia' },
    buttonText: 'Compre já',
    pillPrice: { en: 'R$640.00', pl: '640,00\u00A0BRL' },
  },
  {
    code: 'BE',
    emoji: '🇧🇪',
    flag: flagBe,
    name: { en: 'Belgium', pl: 'Belgia' },
    buttonText: 'Koop nu',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'CA',
    emoji: '🇨🇦',
    flag: flagCa,
    name: { en: 'Canada', pl: 'Kanada' },
    buttonText: 'Buy now',
    pillPrice: { en: 'CA$150.00', pl: '150,00\u00A0CAD' },
  },
  {
    code: 'FR',
    emoji: '🇫🇷',
    flag: flagFr,
    name: { en: 'France', pl: 'Francja' },
    buttonText: 'Acheter maintenant',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'DE',
    emoji: '🇩🇪',
    flag: flagDe,
    name: { en: 'Germany', pl: 'Niemcy' },
    buttonText: 'Jetzt zum Checkout',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'IT',
    emoji: '🇮🇹',
    flag: flagIt,
    name: { en: 'Italy', pl: 'Włochy' },
    buttonText: 'Acquista',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'JP',
    emoji: '🇯🇵',
    flag: flagJp,
    name: { en: 'Japan', pl: 'Japonia' },
    buttonText: '今すぐ購入',
    pillPrice: { en: '19,600円', pl: '19\u00A0600\u00A0JPY' },
  },
  {
    code: 'MX',
    emoji: '🇲🇽',
    flag: flagMx,
    name: { en: 'Mexico', pl: 'Meksyk' },
    buttonText: 'Comprar Ahora',
    pillPrice: { en: '$125.00', pl: '125,00\u00A0MXN' },
  },
  {
    code: 'ES',
    emoji: '🇪🇸',
    flag: flagEs,
    name: { en: 'Spain', pl: 'Hiszpania' },
    buttonText: 'Comprar Ahora',
    pillPrice: { en: '€125.00', pl: '125,00\u00A0EUR' },
  },
  {
    code: 'US',
    emoji: '🇺🇸',
    flag: flagUs,
    name: { en: 'United States', pl: 'Stany Zjednoczone' },
    buttonText: 'Buy now',
    pillPrice: { en: '$125.00', pl: '125,00\u00A0USD' },
  },
  {
    code: 'GB',
    emoji: '🇬🇧',
    flag: flagGb,
    name: { en: 'United Kingdom', pl: 'Wielka Brytania' },
    buttonText: 'Buy now',
    pillPrice: { en: '£100.00', pl: '100,00\u00A0GBP' },
  },
];

export const MAP_PIN_WAVES: readonly { left: string; top: string }[][] = [
  [
    { left: '13%', top: '31%' },
    { left: '13%', top: '60%' },
    { left: '9%', top: '50%' },
    { left: '40%', top: '55%' },
  ],
  [
    { left: '17%', top: '27%' },
    { left: '52%', top: '25%' },
    { left: '53%', top: '34%' },
    { left: '66%', top: '43%' },
  ],
  [
    { left: '14%', top: '42%' },
    { left: '49%', top: '20%' },
    { left: '41%', top: '33%' },
    { left: '52%', top: '83%' },
  ],
];

export const GLOW_CLASSES = [
  'top-[2cqw] -left-[4cqw] w-[20cqw] h-[12cqw] rounded-[340px] opacity-20 transform scale-200 rotate-45 bg-[radial-gradient(#157076,transparent_65%,transparent)]',
  'top-[18cqw] left-[32cqw] w-[18cqw] h-[10cqw] rounded-[340px] opacity-25 transform scale-200 rotate-45 bg-[radial-gradient(#157076,transparent_65%,transparent)]',
  'top-[34cqw] left-[78cqw] w-[18cqw] h-[10cqw] rounded-[340px] opacity-30 transform scale-200 -rotate-[30deg] bg-[radial-gradient(rgba(21,112,118,0.4),rgb(6_26_28)_75%,#061a1c)]',
  'top-[4cqw] -left-[6cqw] w-[52cqw] h-[30cqw] rounded-[340px] opacity-40 transform scale-200 rotate-45 bg-[radial-gradient(rgba(21,112,118,0.4),rgb(6_26_28)_75%,#061a1c)]',
  'top-[80cqw] left-[70cqw] w-[38cqw] h-[22cqw] rounded-[340px] opacity-30 transform scale-200 rotate-45 bg-[radial-gradient(rgba(21,112,118,0.4),rgb(6_26_28)_75%,#061a1c)]',
  'top-[8cqw] -left-[6cqw] w-[52cqw] h-[30cqw] rounded-[340px] opacity-30 transform scale-200 rotate-[53deg] bg-[radial-gradient(rgba(21,112,118,0.6),rgb(6_26_28)_75%,#061a1c)]',
  'top-[60cqw] left-[52cqw] w-[36cqw] h-[30cqw] rounded-[340px] opacity-30 transform scale-200 rotate-[53deg] bg-[radial-gradient(rgba(21,112,118,0.6),rgb(6_26_28)_75%,#061a1c)]',
  'top-[146cqw] left-[70cqw] w-[46cqw] h-[32cqw] rounded-[340px] opacity-30 transform scale-200 rotate-[53deg] bg-[radial-gradient(rgba(21,112,118,0.6),rgb(6_26_28)_75%,#061a1c)]',
] as const;

export interface GrowthCopy {
  heading: string;
  animationAriaLabel: string;
  orderLabel: string;
  shippedLabel: string;
  subHeading: string;
  bodyBeforeMarkets: string;
  marketsLabel: string;
  bodyBetween: string;
  shippingLabel?: string;
  bodyAfter: string;
}

export const GROWTH_COPY: Record<Locale, GrowthCopy> = {
  en: {
    heading: 'Grow around the\u00A0world',
    animationAriaLabel:
      'Animation showing international sales, including “Buy now” button switching to different languages, shipping labels being created, and global map with multiple locations marked as “Shipped”',
    orderLabel: 'Order for',
    shippedLabel: 'Shipped',
    subHeading: 'Sell across\u00A0borders',
    bodyBeforeMarkets: 'Take the complexity out of international selling with ',
    marketsLabel: 'Shopify Markets',
    bodyBetween: '. Deliver products faster and more affordably with ',
    shippingLabel: 'built-in shipping tools',
    bodyAfter: '.',
  },
  pl: {
    heading: 'Rozwijaj się globalnie',
    animationAriaLabel:
      'Animacja pokazująca sprzedaż międzynarodową, w tym przełączanie przycisku Kup teraz na różne języki, tworzenie etykiet wysyłkowych i globalną mapę z wieloma lokalizacjami oznaczonymi jako „Wysłane”',
    orderLabel: 'Zamówienie na',
    shippedLabel: 'Wysłane',
    subHeading: 'Sprzedawaj na rynkach międzynarodowych',
    bodyBeforeMarkets:
      'Shopify upraszcza sprzedaż międzynarodową — od szybszych i\u00A0tańszych dostaw produktów po bardziej lokalną obsługę dzięki ',
    marketsLabel: 'Shopify Markets',
    bodyBetween: '',
    bodyAfter: '.',
  },
};