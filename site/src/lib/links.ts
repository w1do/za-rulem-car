import type { IconName } from '../components/ui/Icon.astro';

/** Пункт сетки ссылок: карточка с подписью, пояснением и необязательной иконкой. */
export interface LinkItem {
  readonly href: string;
  readonly label: string;
  readonly note: string | null;
  /** Иконка в квадратной плашке; без неё карточка показывает только стрелку. */
  readonly icon?: IconName | null;
}

/**
 * Иконки услуг: slug из CMS → иконка интерфейса. Та же связка, что в мега-меню:
 * у каждой услуги своя иконка, у незнакомой — иконка её ветки.
 */
const SERVICE_ICONS: Readonly<Record<string, IconName>> = {
  'prikurit-avto': 'bolt',
  'otogrev-avto': 'defrost',
  'zamena-akkumulyatora': 'battery',
  'vytaschit-iz-gryazi-lebedkoy': 'tow-truck',
  'vyezdnoy-shinomontazh': 'tire',
  avtoelektrik: 'plug',
  'vyezdnoy-master': 'toolbox',
  'podvoz-benzina': 'canister',
  'podvoz-dizelya': 'canister',
  'podvoz-topliva': 'canister',
};

/** Иконка карточки услуги по slug; у неизвестной услуги — иконка ветки. */
export function serviceIcon(slug: string, group: string | null): IconName {
  const icon = SERVICE_ICONS[slug];
  if (icon !== undefined) return icon;
  return group === 'toplivo' ? 'canister' : 'wrench';
}
