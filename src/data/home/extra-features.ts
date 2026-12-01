import type { ImageMetadata } from 'astro';
import type { Locale } from '../routes';

import bgBeforeSvg from '../../assets/media/extra-features/0f8fae1a1bacf6cf241646d36692a5bf.svg';
import bgAfterDesktopSvg from '../../assets/media/extra-features/db0fc18454464505405e12033539b36f.svg';
import bgAfterMobilePng from '../../assets/media/extra-features/f5743094d0fdacdec259319b02956a72.png';
import globeStaticPng from '../../assets/media/extra-features/globe-static.png';

import iconFirstSale from '../../assets/media/extra-features/535f5bd718e99a811b4e0b9dfa3faa08.svg';
import iconCountries from '../../assets/media/extra-features/abefb771c26d7d89ee1d501fbecdff72.svg';
import iconMerchants from '../../assets/media/extra-features/519326ee42b4907f602db4a4008310d8.svg';
import iconTotalSales from '../../assets/media/extra-features/d9a6d7a126107e62f96cf64afa6d3375.svg';
import iconPeakSales from '../../assets/media/extra-features/c038fdc251c0dc8af2cb546cff730758.svg';

export type FactoidId =
  | 'first-sale'
  | '175-countries'
  | '2-million-merchants'
  | '886-billion-total-sales'
  | 'peak-sales';

export interface GlobeFactoid {
  id: FactoidId;
  icon: ImageMetadata;
  wide?: boolean;
  mobilePositionClass?: string;
  heading: Record<Locale, string>;
  subhead: Record<Locale, string>;
}

export const EXTRA_FEATURES_ASSETS = {
  bgBeforeSvg,
  bgAfterDesktopSvg,
  bgAfterMobilePng,
  globeStaticPng,
} as const;

export const GLOBE_TEXTURE_URLS = {
  globeEnvMap: '/media/extra-features/globe/globe_env_map.hdr',
  equirectangularMap: '/media/extra-features/globe/equirectangular_map.png',
  landColors: '/media/extra-features/globe/land_colors.png',
  waterColors: '/media/extra-features/globe/water_colors.png',
  cityDot: '/media/extra-features/globe/city_dot.png',
} as const;

export const GLOBE_FACTOIDS: GlobeFactoid[] = [
  {
    id: 'first-sale',
    icon: iconFirstSale,
    mobilePositionClass: 'left-[4%] bottom-[14%] sm:left-[6%] sm:bottom-[18%]',
    heading: {
      en: 'Every 26 seconds',
      pl: 'Co 26 sekund',
    },
    subhead: {
      en: 'an entrepreneur on Shopify makes their first sale',
      pl: 'przedsiębiorca na Shopify dokonuje pierwszej sprzedaży',
    },
  },
  {
    id: '175-countries',
    icon: iconCountries,
    mobilePositionClass: 'right-[4%] top-[34%] sm:right-[8%] sm:top-[36%]',
    heading: {
      en: '175 countries',
      pl: '175 krajów',
    },
    subhead: {
      en: 'with merchants selling on Shopify',
      pl: 'w których sprzedawcy działają na Shopify',
    },
  },
  {
    id: '2-million-merchants',
    icon: iconMerchants,
    heading: {
      en: 'MILLIONS',
      pl: 'MLN',
    },
    subhead: {
      en: 'of merchants on Shopify',
      pl: 'sprzedawców w Shopify',
    },
  },
  {
    id: '886-billion-total-sales',
    icon: iconTotalSales,
    wide: true,
    mobilePositionClass: 'left-[8%] bottom-[28%] sm:left-[18%] sm:bottom-[24%]',
    heading: {
      en: '$1,600,000,000,000',
      pl: '5\u00A0796\u00A0648\u00A0000\u00A0000,00 PLN.',
    },
    subhead: {
      en: 'total sales and counting',
      pl: 'łączna sprzedaż do tej pory',
    },
  },
  {
    id: 'peak-sales',
    icon: iconPeakSales,
    heading: {
      en: '$5,100,000',
      pl: '18\u00A0472\u00A0000 PLN',
    },
    subhead: {
      en: 'sales per minute during peak sales times',
      pl: 'na minutę w godzinach szczytu sprzedaży',
    },
  },
];

export interface ExtraFeaturesCopy {
  heading: string;
  body: string;
  globeAriaLabel: string;
}

export const EXTRA_FEATURES_COPY: Record<Locale, ExtraFeaturesCopy> = {
  en: {
    heading: 'Rock steady. Blazing\u00A0fast.',
    body: 'Your Shopify store runs strong, even during your most epic product drops.',
    globeAriaLabel:
      'Animation of rotating globe with lines showing sales from Shopify merchants to customers near and far',
  },
  pl: {
    heading: 'Niezawodna stabilność. Błyskawiczne działanie.',
    body: 'Twój sklep Shopify działa płynnie, nawet wtedy, gdy wypuszczasz na rynek najbardziej wyczekiwane, limitowane edycje produktów.',
    globeAriaLabel:
      'Animacja obracającej się kuli ziemskiej z liniami łączącymi sprzedawców Shopify z klientami w różnych miejscach',
  },
};