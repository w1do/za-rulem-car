import type { PartnerEntry } from '@/lib/cms/collections';
import type { ImageValue } from '@/lib/cms/types';
import { readMedia, readSlugList, readText } from '@/lib/cms/values';

/**
 * Карточки партнёров первого экрана. Данные коллекции `partners` сводятся
 * здесь один раз: и стопка на тёмной панели, и подпись в нижней полосе берут
 * один и тот же список, поэтому имя и логотип у них не расходятся.
 */
export interface HeroPartner {
  readonly slug: string;
  readonly name: string;
  readonly initials: string;
  readonly description: string | null;
  readonly discount: string | null;
  readonly caption: string;
  readonly logo: ImageValue | null;
}

/** Больше шести карточек на первом экране не нужно: остальное — в разделе партнёров. */
export const HERO_PARTNER_LIMIT = 6;

/** Инициалы названия для монограммы: первые буквы двух слов («Северный ветер» → СВ). */
export function initialsOf(name: string): string {
  const letters: string[] = [];
  for (const part of name.split(/\s+/).filter((word) => word.length > 0).slice(0, 2)) {
    const letter = part[0];
    if (letter !== undefined) letters.push(letter.toUpperCase());
  }
  return letters.join('');
}

/** «1 город», «2 города», «5 городов»: подпись категории капсом внизу карточки. */
function countLabel(count: number, forms: readonly [string, string, string]): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}

function captionOf(partner: PartnerEntry): string {
  const cities = readSlugList(partner.values.cities).length;
  if (cities > 0) return `${cities} ${countLabel(cities, ['город', 'города', 'городов'])}`;
  const services = readSlugList(partner.values.services).length;
  if (services > 0) return `${services} ${countLabel(services, ['услуга', 'услуги', 'услуг'])}`;
  return 'Партнёр программы';
}

export function heroPartners(partners: readonly PartnerEntry[]): readonly HeroPartner[] {
  return partners.slice(0, HERO_PARTNER_LIMIT).map((partner) => {
    const name = readText(partner.values.name) ?? partner.title;
    return {
      slug: partner.slug,
      name,
      initials: initialsOf(name),
      description: readText(partner.values.description) ?? readText(partner.values.body),
      discount: readText(partner.values.discount),
      caption: captionOf(partner),
      logo: readMedia(partner.values.logo),
    };
  });
}
