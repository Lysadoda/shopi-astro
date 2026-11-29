import type { ImageMetadata } from 'astro';
import type { Locale } from '../routes';

import iconConversions from '../../assets/media/stats/94bf4a2851a16821c472f9e9cf1b5bb7.svg';
import iconShoppers from '../../assets/media/stats/67583e03fbb03b2f502951e163150c8f.svg';
import shopPayLogo from '../../assets/media/stats/2fd05c36a60e97081de65d1568eb7ec0.svg';
import statsBg from '../../assets/media/stats/stats-bg.png';
import statsImageEn from '../../assets/media/stats/stats-image.png';
import statsImagePl from '../../assets/media/stats/stats-image-pl.png';

export const STATS_IMAGES = {
  background: statsBg,
  shopPayLogo,
  checkoutUI: {
    en: statsImageEn,
    pl: statsImagePl,
  },
} as const satisfies {
  background: ImageMetadata;
  shopPayLogo: ImageMetadata;
  checkoutUI: Record<Locale, ImageMetadata>;
};

export interface StatMetric {
  icon: ImageMetadata;
  heading: Record<Locale, string>;
  value: Record<Locale, string>;
  unit: string;
}

export const STATS_METRICS: StatMetric[] = [
  {
    icon: iconConversions,
    heading: { en: 'Higher conversions', pl: 'Wyższy współczynnik konwersji' },
    value: { en: '15', pl: '15' },
    unit: '%',
  },
  {
    icon: iconShoppers,
    heading: { en: 'High-intent shoppers', pl: 'Klienci o wysokiej intencji zakupowej' },
    value: { en: '250M', pl: '250\u00A0mln' },
    unit: '+',
  },
];

export interface StatsCopy {
  bannerHeading: string;
  sectionHeading: string;
  checkoutLabel: string;
  betweenLinks: string;
  shopPayLabel: string;
  afterLinks: string;
  disclaimer: string;
  stageAriaLabel: string;
}

export const STATS_COPY: Record<Locale, StatsCopy> = {
  en: {
    bannerHeading: 'There’s no better place for you to\u00A0build',
    sectionHeading: 'The world’s best-converting\u00A0checkout',
    checkoutLabel: 'Shopify Checkout',
    betweenLinks: ' with ',
    shopPayLabel: 'Shop Pay',
    afterLinks:
      ' converts up to 50% higher than guest checkout and exposes your brand to hundreds of millions of buyers.',
    disclaimer:
      'Based on external study with a Big Three global consulting firm in April, 2023.',
    stageAriaLabel:
      'Image of Shopify’s streamlined and easy-to-use checkout with multiple payment options: Shop Pay, PayPal, and Apple Pay',
  },
  pl: {
    bannerHeading: 'Nie ma\u00A0lepszego miejsca na\u00A0tworzenie',
    sectionHeading: 'Realizacja zakupu z najwyższym na świecie współczynnikiem konwersji',
    checkoutLabel: 'Shopify Checkout',
    betweenLinks: ' z\u00A0',
    shopPayLabel: 'Shop Pay',
    afterLinks:
      ' konwertuje nawet o\u00A050% lepiej niż realizacja zakupu w\u00A0trybie gościa i\u00A0pozwala zaprezentować Twoją markę setkom milionów kupujących.',
    disclaimer:
      'Na podstawie badania zewnętrznego przeprowadzonego w kwietniu 2023 r. przez globalną firmę konsultingową należącą do Wielkiej Trójki.',
    stageAriaLabel:
      'Obraz zoptymalizowanego i łatwego w użyciu procesu płatności Shopify z kilkoma opcjami płatności: Shop Pay, PayPal i Apple Pay',
  },
};