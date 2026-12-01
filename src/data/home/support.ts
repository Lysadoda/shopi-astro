import type { Locale } from '../routes';
import supportPhoto from '../../assets/media/support/support.png';

export const SUPPORT_PHOTO = supportPhoto;

export interface SupportMetric {
  heading: Record<Locale, string>;
  subhead: Record<Locale, string>;
}

export const SUPPORT_METRICS: SupportMetric[] = [
  {
    heading: {
      en: '$5B US loaned out so\u00A0far',
      pl: '$15B PLN pożyczek do tej pory',
    },
    subhead: {
      en: 'Invested in Shopify merchants',
      pl: 'Zainwestowano w sprzedawców Shopify',
    },
  },
  {
    heading: {
      en: 'Funding up to $2M\u00A0US',
      pl: 'Finansowanie do $4M\u00A0PLN',
    },
    subhead: {
      en: 'Amounts tailored to meet your needs',
      pl: 'Kwoty dostosowane do Twoich potrzeb',
    },
  },
  {
    heading: {
      en: '0%\u00A0equity',
      pl: '0%\u00A0udziałów',
    },
    subhead: {
      en: 'No stakes taken—ever',
      pl: 'Żadnych udziałów - nigdy',
    },
  },
];

export interface SupportCopy {
  heading: string;
  beforeLink: string;
  linkLabel: string;
  afterLink: string;
  quote: string;
  author: string;
  authorRolePrefix: string;
  companyName: string;
  companyHref: string;
  photoAlt: string;
}

export const SUPPORT_COPY: Record<Locale, SupportCopy> = {
  en: {
    heading: 'Shopify has your\u00A0back',
    beforeLink: 'If your business needs a boost, ',
    linkLabel: 'Shopify Capital',
    afterLink: ' is here to lend a hand.',
    quote:
      'Shopify Capital has given us the funding we need to stock up on inventory and grow rapidly.',
    author: 'Jessica Wise',
    authorRolePrefix: 'CEO, ',
    companyName: 'Hell Babes',
    companyHref: 'https://hellbabes.co/',
    photoAlt:
      'Photo of Hell Babes CEO Jessica Wise sorting through a rack of tee shirts in her store',
  },
  pl: {
    heading: 'Shopify zawsze cię wspiera',
    beforeLink: 'Jeśli twoja firma potrzebuje wsparcia, ',
    linkLabel: 'Shopify Capital',
    afterLink: ' służy pomocą.',
    quote:
      'Shopify Capital zapewniło nam środki finansowe niezbędne do uzupełnienia zapasów i szybkiego rozwoju.',
    author: 'Jessica Wise',
    authorRolePrefix: 'CEO, ',
    companyName: 'Hell Babes',
    companyHref: 'https://hellbabes.co/',
    photoAlt:
      'Zdjęcie dyrektor generalnej Hell Babes, Jessiki Wise, przeglądającej wieszak z koszulkami w swoim sklepie',
  },
};