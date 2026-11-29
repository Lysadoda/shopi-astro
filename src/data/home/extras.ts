import type { ImageMetadata } from 'astro';
import type { Locale } from '../routes';

import svgTopLeft from '../../assets/media/extras/c759c61b160a763d6a93ef1aebd07d6a.svg';
import svgTopRight from '../../assets/media/extras/0c0c5226a7fa616d89d03874a2308670.svg';
import svgTopMiddle from '../../assets/media/extras/833df85b2f84dbf6e98d06acd5483591.svg';
import svgBottomRight from '../../assets/media/extras/a0f6ba5d1baeabed82145e0a4975de93.svg';

import image1En from '../../assets/media/extras/image-1.jpg';
import image1Pl from '../../assets/media/extras/image-1-pl.png';
import image2Img from '../../assets/media/extras/image-2.png';
import image3Img from '../../assets/media/extras/image-3.jpg';

export const EXTRAS_CONNECTOR_SVGS = {
  topLeft: svgTopLeft,
  topRight: svgTopRight,
  topMiddle: svgTopMiddle,
  bottomRight: svgBottomRight,
} as const;

export const EXTRAS_CARD_IMAGES = {
  left: {
    en: { src: image1En, widths: [200, 400, 600] },
    pl: { src: image1Pl, widths: [200, 400, 600, 800, 1000] },
  },
  middle: {
    src: image2Img,
    widths: [200, 400, 600, 800, 1000, 1200],
  },
  right: {
    src: image3Img,
    widths: [200, 400, 600, 800],
  },
} as const satisfies {
  left: Record<Locale, { src: ImageMetadata; widths: number[] }>;
  middle: { src: ImageMetadata; widths: number[] };
  right: { src: ImageMetadata; widths: number[] };
};

export interface ExtrasCopy {
  heading: string;
  beforeUcp: string;
  ucpLabel: string;
  betweenLinks: string;
  devDocsLabel: string;
  afterLinks: string;
  stageAriaLabel: string;
  hydrogenSrLabel: string;
  forkSrLabel: string;
  middleCardLabel: string;
  leftCardLabel: string;
  rightCardLabel: string;
}

export const EXTRAS_COPY: Record<Locale, ExtrasCopy> = {
  en: {
    heading: 'Hyperdriven by AI. Commerce to the\u00A0core.',
    beforeUcp: "Shopify's ",
    ucpLabel: 'Universal Commerce Protocol',
    betweenLinks: ' and ',
    devDocsLabel: 'APIs, tools, and primitives',
    afterLinks:
      ' give devs the power to build agentic commerce experiences that businesses are looking for.',
    stageAriaLabel:
      'Image with multiple screens showing examples of customizing Shopify checkout and building with Hydrogen, Shopify’s headless commerce toolkit',
    hydrogenSrLabel: 'Hydrogen: Shopify’s headless commerce toolkit',
    forkSrLabel: 'shopify.dev',
    middleCardLabel: 'Build custom storefronts',
    leftCardLabel: 'Build for AI',
    rightCardLabel: 'Build apps',
  },
  pl: {
    heading: 'Napędzane przez AI. Stworzone dla handlu.',
    beforeUcp: 'Rozwiązania Shopify, takie jak ',
    ucpLabel: 'Universal Commerce Protocol',
    betweenLinks: ' oraz ',
    devDocsLabel: 'interfejsy API, narzędzia i elementy bazowe',
    afterLinks:
      ', dają programistom możliwość budowania środowisk wykorzystujących handel oparty na agentach, czego właśnie oczekują firmy.',
    stageAriaLabel:
      'Obraz przedstawiający wiele ekranów z\u00A0przykładami personalizacji etapu realizacji zakupu w\u00A0Shopify i\u00A0tworzenia rozwiązań za pomocą Hydrogen — zestawu narzędzi headless commerce od Shopify.',
    hydrogenSrLabel: 'Hydrogen: zestaw narzędzi headless commerce od Shopify',
    forkSrLabel: 'shopify.dev',
    middleCardLabel: 'Twórz niestandardowe witryny sklepów',
    leftCardLabel: 'Twórz rozwiązania AI',
    rightCardLabel: 'Twórz aplikacje',
  },
};