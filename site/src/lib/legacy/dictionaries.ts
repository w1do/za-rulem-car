/**
 * Словари динамических разделов старого сайта (docs/seo/url-registry-full.csv).
 * Слаги — единственный источник истины для `{fuel}`, `{kind}` и каналов чата:
 * неизвестный слаг даёт 404, а не догадку в URL.
 *
 * Списки каналов и их подписи восстановлены из бандла живого чата
 * (`_astro/ChatThread.*.js`, массив каналов `general/ai95/ai92/ai100/dt/queue`).
 */
import { AZS_KINDS, CHAT_FUELS } from '@/lib/routes';

/** Канал чата водителей: общий, по марке топлива или про очереди. */
export type ChatTopicId = 'general' | 'ai92' | 'ai95' | 'ai100' | 'dt' | 'queue';

export interface ChatTopic {
  readonly id: ChatTopicId;
  readonly title: string;
  readonly hint: string;
  readonly placeholder: string;
}

/** Каналы чата — как на живом: тот же порядок, те же подписи и подсказки. */
export const CHAT_TOPICS: readonly ChatTopic[] = [
  {
    id: 'general',
    title: 'Общий чат',
    hint: 'Где сейчас есть топливо',
    placeholder: 'Например: где сейчас есть топливо в центре?',
  },
  {
    id: 'ai95',
    title: 'АИ-95',
    hint: 'Наличие и очереди',
    placeholder: 'Например: есть ли АИ-95 на Мельникайте?',
  },
  {
    id: 'ai92',
    title: 'АИ-92',
    hint: 'Наличие и очереди',
    placeholder: 'Например: где найти АИ-92 в Заречном?',
  },
  {
    id: 'ai100',
    title: 'АИ-100',
    hint: 'Наличие и очереди',
    placeholder: 'Например: где в наличии АИ-100?',
  },
  {
    id: 'dt',
    title: 'Дизель · ДТ',
    hint: 'Где заправить дизель по трассе',
    placeholder: 'Например: где заправить дизель по трассе?',
  },
  {
    id: 'queue',
    title: 'Очереди на АЗС',
    hint: 'Сколько сейчас ждать',
    placeholder: 'Например: какая сейчас очередь на АЗС?',
  },
];

export function isChatTopic(value: string): value is ChatTopicId {
  return CHAT_TOPICS.some((topic) => topic.id === value);
}

export function findChatTopic(value: string): ChatTopic | null {
  return CHAT_TOPICS.find((topic) => topic.id === value) ?? null;
}

export interface ChatFuelEntry {
  /** Слаг марки в адресе `/{city}/chat-voditeley/{fuel}`. */
  readonly slug: string;
  /** Подпись марки: «АИ-92», «ДТ». */
  readonly label: string;
  /** Название марки в карточке «Другие виды топлива». */
  readonly cardTitle: string;
  /** Канал чата, в который ведёт страница марки. */
  readonly topic: ChatTopicId;
}

/** Марки топлива городского чата: `ai92`, `ai95`, `ai100`, `dt` (40/22/4/2 URL в реестре). */
export const CHAT_FUEL_ENTRIES: readonly ChatFuelEntry[] = [
  { slug: 'ai92', label: 'АИ-92', cardTitle: 'Бензин АИ-92', topic: 'ai92' },
  { slug: 'ai95', label: 'АИ-95', cardTitle: 'Бензин АИ-95', topic: 'ai95' },
  { slug: 'ai100', label: 'АИ-100', cardTitle: 'Бензин АИ-100', topic: 'ai100' },
  { slug: 'dt', label: 'ДТ', cardTitle: 'Дизельное топливо', topic: 'dt' },
];

export function findChatFuel(slug: string): ChatFuelEntry | null {
  return CHAT_FUEL_ENTRIES.find((fuel) => fuel.slug === slug) ?? null;
}

export function otherChatFuels(slug: string): readonly ChatFuelEntry[] {
  return CHAT_FUEL_ENTRIES.filter((fuel) => fuel.slug !== slug);
}

export interface AzsKindEntry {
  /** Слаг вида в адресе `/{city}/azs/{kind}`. */
  readonly slug: string;
  /** Подпись для ссылок и крошек: «Дешёвые заправки». */
  readonly label: string;
  /** Сравнительная степень для заголовков: «дешёвые», «дорогие». */
  readonly comparative: string;
  /** Слово для title: «дешёвый», «дорогой». */
  readonly titleWord: string;
  /** Заголовок рейтинга: «Самые дешёвые заправки в городе». */
  readonly h1: string;
  /** Подзаголовок первого блока: «Где бензин дешевле». */
  readonly priceHeadline: string;
  /** Рейтинг по марке: «Топ-5 дешёвых АЗС: {fuel} в городе». */
  readonly ratingTitle: string;
  /** Вводный абзац первого блока. */
  readonly ratingLead: string;
  /** Блок чата: «Обсудить дешёвые АЗС в городе». */
  readonly chatTitle: string;
}

/** Виды АЗС: `deshevye-zapravki`, `dorogie-zapravki` (46 URL в реестре). */
export const AZS_KIND_ENTRIES: readonly AzsKindEntry[] = [
  {
    slug: 'deshevye-zapravki',
    label: 'Дешёвые заправки',
    comparative: 'дешёвые',
    titleWord: 'дешёвый',
    h1: 'Самые дешёвые заправки',
    priceHeadline: 'Где бензин дешевле',
    ratingTitle: 'Топ-5 дешёвых АЗС',
    ratingLead:
      'Рейтинг составлен отдельно для АИ-92, АИ-95, АИ-100 и дизельного топлива. В каждой карточке указан адрес АЗС, свежая цена и изменение относительно предыдущего получасового снимка.',
    chatTitle: 'Обсудить дешёвые АЗС',
  },
  {
    slug: 'dorogie-zapravki',
    label: 'Дорогие заправки',
    comparative: 'дорогие',
    titleWord: 'дорогой',
    h1: 'Самые дорогие заправки',
    priceHeadline: 'Где бензин дороже',
    ratingTitle: 'Топ-5 дорогих АЗС',
    ratingLead:
      'Рейтинг показывает верхнюю часть ценового диапазона отдельно по каждой марке топлива. Проверяйте адрес, время обновления и изменение цены перед поездкой.',
    chatTitle: 'Обсудить дорогие АЗС',
  },
];

export function findAzsKind(slug: string): AzsKindEntry | null {
  return AZS_KIND_ENTRIES.find((kind) => kind.slug === slug) ?? null;
}

export function oppositeAzsKind(slug: string): AzsKindEntry {
  return AZS_KIND_ENTRIES.find((kind) => kind.slug !== slug) ?? AZS_KIND_ENTRIES[0]!;
}

/** Пустое состояние рейтинга АЗС — текст живого сайта, без выдуманных цифр. */
export function azsEmptyState(fuelLabel: string): { readonly title: string; readonly note: string } {
  return {
    title: `Свежих цен ${fuelLabel} пока недостаточно`,
    note: 'Секция появится после получения актуальных адресных данных минимум от одной открытой АЗС.',
  };
}

/** Сегмент марки топлива в профилях исполнителей: `/drivers/{city}/binzin/{name}`. */
export const DRIVER_FUEL_SLUGS: readonly string[] = ['binzin'];

export function isDriverFuelSlug(value: string): boolean {
  return DRIVER_FUEL_SLUGS.includes(value);
}

/**
 * Слаги марок и видов АЗС повторяют `routes.ts`: там словари нужны для адресов,
 * здесь — для текста. Тест `legacy-dictionaries` следит, чтобы списки не разъехались.
 */
export const ROUTE_CHAT_FUEL_SLUGS: readonly string[] = CHAT_FUELS.map((fuel) => fuel.slug);
export const ROUTE_AZS_KIND_SLUGS: readonly string[] = AZS_KINDS.map((kind) => kind.slug);
