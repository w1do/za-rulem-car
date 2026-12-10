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
  },
  /**
   * Фоны секций редизайна. Декоративные: пустой alt, в дерево доступности
   * не попадают, непрозрачность задаётся в компоненте.
   */
  backgrounds: {
    /** Градиент hero и футера. */
    footer: asset('bg-blue-light-03.svg', '', 1440, 900),
    /** Градиент чередующихся секций ниже первого экрана. */
    sections: asset('bg-blue-light-08.svg', '', 1440, 900),
    /** Фон тёмной секции «Почему мы». */
    dark: asset('bg-sky-dark-02.svg', '', 1440, 900),
    /** Mesh для ленты с заявкой и подписки. */
    mesh: asset('bg-mesh-04.svg', '', 1440, 900),
    /** Сетка-«линейка» под заголовками, непрозрачность не выше 0.08. */
    gridAxes: asset('bg-grid-graph-axes.svg', '', 1440, 900),
    /** Пунктирная сетка плейсхолдера карты. */
    gridDashed: asset('bg-grid-dashed.svg', '', 1440, 900),
    /** Россыпь инструментов, непрозрачность не выше 0.06. */
    toolsScatter: asset('bg-tools-scatter.svg', '', 1440, 900),
    /** Точки, непрозрачность не выше 0.08. */
    polkaDots: asset('bg-polka-dots.svg', '', 20, 20),
  },
  /** Декор CTA-блоков и пустых состояний: орбы и плитка. */
  decor: {
    orbBooking: asset('decor-orb-booking.svg', '', 400, 400),
    orbSearch: asset('decor-orb-search.svg', '', 400, 400),
    tileCalendar: asset('decor-tile-calendar.svg', '', 400, 400),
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
  /** Иконки набора редизайна из склада ассетов: машины, карта, статусы. */
  icons: {
    sedan: asset('icon-car-sedan.svg', 'Седан', 24, 24),
    suv: asset('icon-car-suv.svg', 'Кроссовер', 24, 24),
    electricCar: asset('icon-car-electric.svg', 'Электромобиль', 24, 24),
    towTruck: asset('icon-tow-truck.svg', 'Эвакуатор', 24, 24),
    mapPin: asset('icon-map-pin-v2.svg', 'Метка на карте', 24, 24),
    placemarker: asset('icon-placemarker.svg', 'Метка места', 24, 24),
    batteryEmpty: asset('icon-battery-empty.svg', 'Разряженный аккумулятор', 24, 24),
    snowflake: asset('icon-snowflake.svg', 'Снежинка', 24, 24),
    shieldCheck: asset('icon-shield-check.svg', 'Гарантия', 24, 24),
    arrowUpRight: asset('icon-arrow-up-right.svg', 'Переход по ссылке', 24, 24),
    play: asset('icon-play.svg', 'Смотреть видео', 24, 24),
    road: asset('icon-road-solid.svg', 'Трасса', 24, 24),
    clock: asset('icon-clock.svg', 'Время работы', 24, 24),
    userCheck: asset('icon-user-check.svg', 'Проверенный водитель', 24, 24),
    /** Вопросы и поддержка: чат водителей. */
    supportChat: asset('icon-support-chat.svg', 'Чат водителей', 24, 24),
    /** Цены и расчёт: карточки про стоимость и смету. */
    calculator: asset('icon-calculator.svg', 'Расчёт цены', 24, 24),
    /** График и время ожидания: когда обновляли наблюдения. */
    schedule: asset('icon-schedule.svg', 'Время наблюдения', 24, 24),
    /** Доставка топлива курьером. */
    deliveryTruck: asset('icon-delivery-truck.svg', 'Доставка топлива', 24, 24),
  },
  illustrations: {
    mapNavigation: asset('ill-map-navigation.svg', 'Навигатор с заявками на карте', 1024, 1024),
    mapPin: asset('ill-map-pin.svg', 'Метка заявки на карте города', 40, 40),
    partnership: asset('ill-partnership.svg', 'Водитель и клиент договариваются о поездке', 40, 40),
    phoneNavigation: asset('ill-phone-navigation.svg', 'Телефон с маршрутом на карте', 1024, 1024),
    userLocation: asset('ill-user-location.svg', 'Точка пользователя на карте', 40, 40),
    globeMap: asset('ill-globe-map.svg', 'Карта мира с метками городов', 1024, 1024),
    electricCar: asset('ill-electric-car.svg', 'Электромобиль на зарядке', 1024, 1024),
    /** Левая колонка FAQ: оператор поддержки отвечает на вопрос. */
    supportChat: asset('ill-support-chat.svg', 'Оператор поддержки отвечает на вопрос водителя', 192, 192),
    /** Полоса заявки на главной: робот-ассистент принимает заявку в чате. */
    robot: asset('ill-robot.svg', 'Робот-ассистент принимает заявку в чате', 240, 240),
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
