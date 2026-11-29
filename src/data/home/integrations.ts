import type { Locale } from '../routes';
import integrationsSprite from '../../assets/media/integrations/integrations.jpg';

export const INTEGRATIONS_SPRITE = integrationsSprite;

export const INTEGRATIONS_STRIP_COUNT = 4;

export interface IntegrationsCopy {
  heading: string;
  beforeLink: string;
  linkLabel: string;
  linkHref: string;
  afterLink: string;
  marqueeAriaLabel: string;
}

export const INTEGRATIONS_COPY: Record<Locale, IntegrationsCopy> = {
  en: {
    heading: 'Customize everything with\u00A0apps',
    beforeLink: 'The Shopify App Store has ',
    linkLabel: '21,000+ commerce apps',
    linkHref: 'https://apps.shopify.com/',
    afterLink: ' for whatever specialized features your business might need.',
    marqueeAriaLabel:
      'Scrolling animation with hundreds of logos of our top commerce apps',
  },
  pl: {
    heading: 'Dostosuj każdy szczegół za pomocą aplikacji',
    beforeLink: 'W sklepie Shopify App Store dostępnych jest ',
    linkLabel: 'ponad 21\u00A0000 aplikacji e-commerce',
    linkHref: 'https://apps.shopify.com/?locale=pl',
    afterLink:
      '. Znajdziesz wśród nich wszystkie specjalistyczne funkcje, których może potrzebować Twoja firma.',
    marqueeAriaLabel:
      'Przewijana animacja prezentująca setki logotypów najlepszych aplikacji e-commerce',
  },
};