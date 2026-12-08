/**
 * Реестр картинок сайта: SVG из склада ассетов лежат в `site/public/media`.
 * Здесь — путь, alt-текст и собственные размеры файла: по ним компонент
 * `MediaImage` держит пропорции и страница не дёргается при загрузке.
 */

export interface MediaAsset {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

function asset(file: string, alt: string, width: number, height: number): MediaAsset {
  return { src: `/media/${file}`, alt, width, height };
}

/** Иконки склада нарисованы в сетке 24×24, иллюстрации — крупнее. */
export const media = {
  /** Обложка по умолчанию для `og:image` и `twitter:card`. */
  openGraph: {
    default: asset('og-default.png', 'За рулём — помощь водителям на дороге', 1200, 630),
  },
  home: {
    hero: asset('hero-map-locations.svg', 'Водитель выбирает город на карте', 1024, 1024),
    heroBackground: asset('bg-automotive-rows.svg', '', 1440, 900),
  },
  /** Марка сайта: маленькая машина рядом с названием. */
  brand: asset('icon-car.svg', 'Автомобиль', 24, 24),
  /** Пустое состояние: нет заявок, городов или записей. */
  emptyState: asset('icon-empty.svg', 'Пустой список', 24, 24),
  services: {
    master: asset('icon-service-master.svg', 'Выездной мастер с инструментом', 32, 32),
    fuel: asset('icon-service-fuel.svg', 'Доставка топлива фургоном', 24, 24),
    jumpstart: asset('icon-service-jumpstart.svg', 'Прикурить автомобиль', 24, 24),
    battery: asset('icon-service-battery.svg', 'Разряженный аккумулятор', 24, 24),
    warm: asset('icon-service-warm.svg', 'Отогрев автомобиля в мороз', 24, 24),
    electric: asset('icon-service-electric.svg', 'Автоэлектрик', 24, 24),
  },
  sections: {
    cities: asset('icon-map-pin.svg', 'Метка на карте', 24, 24),
    roads: asset('icon-road.svg', 'Трасса', 24, 24),
    fuelCards: asset('icon-fuel-card.svg', 'Топливная карта', 24, 24),
    azs: asset('icon-location.svg', 'АЗС на карте', 24, 24),
    partners: asset('icon-discount.svg', 'Скидка партнёра', 24, 24),
    cases: asset('icon-case.svg', 'Подтверждённый результат', 24, 24),
    reviews: asset('icon-star.svg', 'Оценка отзыва', 24, 24),
    faq: asset('icon-question.svg', 'Вопрос', 24, 24),
    blog: asset('icon-news.svg', 'Статья блога', 24, 24),
    cta: asset('icon-phone.svg', 'Звонок', 24, 24),
  },
  illustrations: {
    mapNavigation: asset('ill-map-navigation.svg', 'Навигатор с заявками на карте', 1024, 1024),
    mapPin: asset('ill-map-pin.svg', 'Метка заявки на карте города', 40, 40),
    partnership: asset('ill-partnership.svg', 'Водитель и клиент договариваются о поездке', 40, 40),
  },
} as const;

/** Иконка услуги по slug из CMS; неизвестной услуге — иконка её ветки. */
const SERVICE_ICONS: Readonly<Record<string, MediaAsset>> = {
  'prikurit-avto': media.services.jumpstart,
  'zamena-akkumulyatora': media.services.battery,
  'otogrev-avto': media.services.warm,
  avtoelektrik: media.services.electric,
  'podvoz-benzina': media.services.fuel,
  'vyezdnoy-master': media.services.master,
};

export function serviceIcon(slug: string, group: string | null): MediaAsset {
  const icon = SERVICE_ICONS[slug];
  if (icon !== undefined) return icon;
  return group === 'toplivo' ? media.services.fuel : media.services.master;
}
