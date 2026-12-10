import { leadMessage, leadRequestId } from './leads';
import type { LeadRequest } from './leads';
import type { GeoPoint } from './nearby';
import { normalizePhone } from './phone-mask';

/**
 * Заявка с карты главной: поля модалки превращаются в тело `/api/leads`.
 * Сборка и проверка полей — чистые функции, их держат тесты: разметка модалки
 * не должна решать, что уходит в сервис заявок.
 */

export const MAP_LEAD_SOURCE = 'home-map';
export const MAP_LEAD_SUBJECT = 'Заявка с карты';

/** Чипы частых ситуаций: текст подставляется в поле проблемы одним кликом. */
export const MAP_LEAD_CHIPS = [
  'Не заводится',
  'Закончилось топливо',
  'Прикурить',
  'Эвакуатор',
  'Замена колеса',
  'ДТП',
] as const;

/** Сервис, выбранный в карточке: попадает в текст заявки и в её details. */
export interface MapLeadPartner {
  readonly slug: string;
  readonly name: string;
  readonly discount: string | null;
}

export interface MapLeadFields {
  readonly name: string;
  /** Значение поля с маской: нормализацию делает `buildMapLeadRequest`. */
  readonly phone: string;
  /** Telegram-ник или почта в одном поле: разложить — задача `splitContact`. */
  readonly contact: string;
  readonly problem: string;
  readonly address: string;
  readonly point: GeoPoint | null;
  readonly city: string | null;
  readonly partner: MapLeadPartner | null;
  /** Ловушка для роботов: человек её не видит. */
  readonly honeypot: string;
}

export interface ContactParts {
  readonly telegram: string | null;
  readonly email: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

/**
 * Контакт из одного поля: почта уходит в `email`, всё остальное — в `telegram`.
 * Ник без собаки тоже ник: «nick» → «@nick».
 */
export function splitContact(value: string): ContactParts {
  const text = value.trim();
  if (text === '') return { telegram: null, email: null };
  if (EMAIL_PATTERN.test(text)) return { telegram: null, email: text };
  const handle = text.startsWith('@') ? text : `@${text.replace(/^@+/u, '')}`;
  return { telegram: handle, email: null };
}

/** Клик по чипу дописывает ситуацию к уже набранному тексту, без повторов. */
export function appendProblem(current: string, chip: string): string {
  const text = current.trim();
  if (text === '') return chip;
  if (text.toLowerCase().includes(chip.toLowerCase())) return text;
  return `${text.replace(/[.;]+$/u, '')}. ${chip}`;
}

export type MapLeadField = 'name' | 'phone' | 'contact' | 'problem' | 'consent';

export type MapLeadErrors = Readonly<Partial<Record<MapLeadField, string>>>;

/**
 * Поля ответа сервиса заявок: ключ `details` → поле модалки. Остальные ключи
 * (`payload.lat`, `payload.address` и прочие details) в форме не показываются
 * полем — их отказ выводится текстом под формой.
 */
export const MAP_LEAD_SERVER_FIELDS: Readonly<Record<string, MapLeadField>> = {
  name: 'name',
  phone: 'phone',
  email: 'contact',
  telegram: 'contact',
  subject: 'problem',
  message: 'problem',
  'payload.name': 'name',
};

/** Подписи details, которых в форме нет: человек должен понять, что именно не приняли. */
const DETAIL_FIELD_LABELS: Readonly<Record<string, string>> = {
  'payload.lat': 'Координаты',
  'payload.lon': 'Координаты',
  'payload.address': 'Адрес',
  'payload.city': 'Город',
  'payload.partner_slug': 'Сервис',
  'payload.partner_name': 'Сервис',
  'payload.discount': 'Скидка',
  'payload.request_id': 'Номер запроса',
  'payload.page_url': 'Адрес страницы',
};

export interface MapLeadServerFailure {
  /** Отказы, которые показываются у своих полей: `aria-invalid` и текст под полем. */
  readonly fields: MapLeadErrors;
  /** Отказы полей, которых в форме нет: строка «Название: текст сервиса». */
  readonly other: readonly string[];
}

/**
 * Отказ сервиса заявок, разложенный по полям модалки. Сервис присылает
 * `details` вроде `{phone: '…'}`, `{telegram: '…'}` или `{'payload.lat': '…'}`:
 * первое уходит к полю, второе — текстом с названием поля.
 */
export function mapLeadServerErrors(details: Readonly<Record<string, string>>): MapLeadServerFailure {
  const fields: Partial<Record<MapLeadField, string>> = {};
  const other: string[] = [];

  for (const [field, text] of Object.entries(details)) {
    if (text === '') continue;
    const target = MAP_LEAD_SERVER_FIELDS[field];
    if (target !== undefined) {
      if (fields[target] === undefined) fields[target] = text;
      continue;
    }
    const line = `${DETAIL_FIELD_LABELS[field] ?? field}: ${text}`;
    if (!other.includes(line)) other.push(line);
  }

  return { fields, other };
}

/** Текст под формой: выделенные поля — общей фразой, остальные — строкой с названием. */
export function leadServerErrorText(failure: MapLeadServerFailure): string {
  const lines: string[] = [];
  if (Object.keys(failure.fields).length > 0) lines.push('Проверьте выделенные поля и отправьте ещё раз.');
  lines.push(...failure.other);
  return lines.join('\n');
}

/** Проверка до отправки: обязательные поля и формат контакта. */
export function validateMapLead(fields: MapLeadFields, consent: boolean): MapLeadErrors {
  const errors: Partial<Record<MapLeadField, string>> = {};
  if (fields.name.trim().length < 2) errors.name = 'Укажите имя — так понятнее, к кому обращаться';
  if (normalizePhone(fields.phone) === null) errors.phone = 'Телефон в формате +7 (999) 000-00-00';
  const contact = fields.contact.trim();
  if (contact !== '' && !EMAIL_PATTERN.test(contact) && !contact.startsWith('@')) {
    errors.contact = 'Telegram — с @ в начале, почта — вида name@example.ru';
  }
  if (fields.problem.trim().length < 3) errors.problem = 'Опишите, что случилось';
  if (!consent) errors.consent = 'Без согласия на обработку персональных данных заявку не отправить';
  return errors;
}

/** Тело заявки: имя, проблема и адрес в тексте, координаты и сервис — в details. */
export function buildMapLeadRequest(fields: MapLeadFields): LeadRequest {
  const { telegram, email } = splitContact(fields.contact);
  const name = fields.name.trim();
  const address = fields.address.trim();
  const city = fields.city?.trim() ?? '';

  const details: Record<string, unknown> = {};
  if (name !== '') details['name'] = name;
  if (fields.point !== null) {
    // Платформа заявок принимает `payload` только строками: числа в details дают 422.
    details['lat'] = fields.point.latitude.toFixed(6);
    details['lon'] = fields.point.longitude.toFixed(6);
  }
  if (address !== '') details['address'] = address;
  if (city !== '') details['city'] = city;
  if (fields.partner !== null) {
    details['partner_slug'] = fields.partner.slug;
    details['partner_name'] = fields.partner.name;
    if (fields.partner.discount !== null) details['discount'] = fields.partner.discount;
  }

  return {
    source: MAP_LEAD_SOURCE,
    requestId: leadRequestId(),
    subject: MAP_LEAD_SUBJECT,
    message: leadMessage(fields.problem.trim(), [
      name === '' ? null : `Имя: ${name}`,
      address === '' ? null : `Адрес: ${address}`,
    ]),
    phone: normalizePhone(fields.phone) ?? fields.phone.trim(),
    email,
    telegram,
    details,
    honeypot: fields.honeypot,
  };
}
