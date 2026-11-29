import type { ImageMetadata } from 'astro';
import type { Locale } from '../routes';
// TODO \u00A0
import card1Img from '../../assets/media/plans/card-1.jpg';
import card1RevImg from '../../assets/media/plans/card-1-rev.jpg';
import card2Img from '../../assets/media/plans/card-2.png';
import card2RevImg from '../../assets/media/plans/card-2-rev.jpg';
import card3Img from '../../assets/media/plans/card-3.jpg';
import card3RevImg from '../../assets/media/plans/card-3-rev.jpg';

export interface PlanCardCopy {
  title: string;
  beforeStrong: string;
  strong: string;
  afterStrong: string;
  imageAlt: string;
  hoverImageAlt: string;
}

export interface PlanCard {
  index: number;
  componentName: string;
  image: ImageMetadata;
  hoverImage: ImageMetadata;
  widths: number[];
  copy: Record<Locale, PlanCardCopy>;
}

export const PLANS_SECTION_COPY: Record<
  Locale,
    {
    heading: string;
    ctaLabel: string;
    dotsNavLabel: string;
    dotLabelPrefix: string;
  }
> = {
  en: {
    heading: 'For anyone from entrepreneurs to enterprise',
    ctaLabel: 'Pick a plan that fits',
    dotsNavLabel: 'Choose a slide',
    dotLabelPrefix: 'Go to slide',
  },
  pl: {
    heading: 'Dla każdego – od początkujących przedsiębiorców po wielkie firmy',
    ctaLabel: 'Wybierz plan odpowiedni dla Ciebie',
    dotsNavLabel: 'Wybierz slajd',
    dotLabelPrefix: 'Przejdź do slajdu',
  },
};

export const PLANS_CARDS: PlanCard[] = [
  {
    index: 0,
    componentName: 'card-get-started-fast',
    image: card1Img,
    hoverImage: card1RevImg,
    widths: [200, 400, 600, 800, 916],
    copy: {
      en: {
        title: 'Get started\u00A0fast',
        beforeStrong: 'Jackie Prince launched ',
        strong: 'Guests on Earth',
        afterStrong: " out of her home. Now it's a $4M+ business.",
        imageAlt: 'Photo of Guests on Earth natural cleaning products',
        hoverImageAlt: 'Photo of Guests on Earth products in use',
      },
      pl: {
        title: 'Zacznij szybko',
        beforeStrong: 'Jackie Prince założyła ',
        strong: 'Guests on Earth',
        afterStrong: ' we własnym domu. Dziś to biznes wart ponad 4 mln USD.',
        imageAlt: 'Zdjęcie naturalnych środków czystości marki Guests on Earth',
        hoverImageAlt: 'Zdjęcie produktów marki Guests on Earth w użyciu',
      },
    },
  },
  {
    index: 1,
    componentName: 'card-grow-as-big-as-you-want',
    image: card2Img,
    hoverImage: card2RevImg,
    widths: [200, 400, 600, 800, 916],
    copy: {
      en: {
        title: 'Grow as big as you\u00A0want',
        beforeStrong: '',
        strong: 'Our Place',
        afterStrong: ' grew from a one-product shop into a cookware empire.',
        imageAlt: 'Photo of Our Place cookware products',
        hoverImageAlt: 'Photo of Our Place kitchen products',
      },
      pl: {
        title: 'Rośnij, ile chcesz',
        beforeStrong: 'Marka ',
        strong: 'Our Place',
        afterStrong:
          ' zaczynała jako sklep z jednym produktem, a dziś jest imperium w branży naczyń kuchennych.',
        imageAlt: 'Zdjęcie naczyń kuchennych marki Our Place',
        hoverImageAlt: 'Zdjęcie akcesoriów kuchennych marki Our Place',
      },
    },
  },
  {
    index: 2,
    componentName: 'card-raise-the-bar',
    image: card3Img,
    hoverImage: card3RevImg,
    widths: [200, 400, 600, 800, 914],
    copy: {
      en: {
        title: 'Raise the\u00A0bar',
        beforeStrong: 'Iconic toymaker ',
        strong: 'Mattel',
        afterStrong: ' sells direct to shoppers all around the world. All powered by Shopify.',
        imageAlt: 'Photo of MATTEL corporate headquarters',
        hoverImageAlt: 'Image of Barbie, Hot Wheels, and other popular MATTEL products',
      },
      pl: {
        title: 'Podnieś poprzeczkę',
        beforeStrong: 'Kultowy producent zabawek, firma ',
        strong: 'Mattel',
        afterStrong:
          ', sprzedaje bezpośrednio do klientów na całym świecie. Wszystko to na platformie Shopify.',
        imageAlt: 'Zdjęcie siedziby głównej firmy MATTEL',
        hoverImageAlt: 'Obraz Barbie, Hot Wheels i innych popularnych produktów firmy MATTEL',
      },
    },
  },
];