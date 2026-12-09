import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { LeadSubmitError, leadErrorMessage, leadMessage, leadRequestId, submitLead } from '@/lib/leads';
import type { LeadRequest } from '@/lib/leads';
import './RequestForm.css';

const SUBJECT = 'Заявка с сайта';
const SOURCE = 'request-page';
const DEFAULT_MESSAGE = 'Клиент просит перезвонить.';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface Props {
  /** Город страницы из middleware: подставляется в поле, человек может его поправить. */
  city?: string | null;
}

interface Values {
  readonly name: string;
  readonly phone: string;
  readonly email: string;
  readonly telegram: string;
  readonly city: string;
  /** Точка или АЗС свободным текстом: каталога на этой странице нет. */
  readonly point: string;
  readonly message: string;
  /** Ловушка для роботов: человек это поле не видит и не заполняет. */
  readonly website: string;
}

type FieldName = 'phone' | 'email' | 'telegram' | 'message';

type FieldErrors = Readonly<Partial<Record<FieldName, string>>>;

type Status = 'idle' | 'sending' | 'success' | 'error';

/** Поля заявки, к которым привязывается отказ сервиса: ключи — поля тела заявки. */
const LEAD_FIELDS: Readonly<Record<string, FieldName>> = {
  phone: 'phone',
  email: 'email',
  telegram: 'telegram',
  message: 'message',
};

function initialValues(city: string | null | undefined): Values {
  return { name: '', phone: '', email: '', telegram: '', city: city ?? '', point: '', message: '', website: '' };
}

/** Тело заявки из полей формы: контакты, точка и текст ситуации. */
export function buildLeadRequest(values: Values): LeadRequest {
  const name = values.name.trim();
  const email = values.email.trim();
  const telegram = values.telegram.trim();
  const city = values.city.trim();
  const point = values.point.trim();
  const text = values.message.trim();

  return {
    source: SOURCE,
    requestId: leadRequestId(),
    subject: SUBJECT,
    message: leadMessage(text === '' ? DEFAULT_MESSAGE : text, [
      name === '' ? null : `Имя: ${name}`,
      city === '' ? null : `Город: ${city}`,
      point === '' ? null : `Точка: ${point}`,
    ]),
    phone: values.phone.trim(),
    email: email === '' ? null : email,
    telegram: telegram === '' ? null : telegram,
    details: {
      ...(name === '' ? {} : { name }),
      ...(city === '' ? {} : { city }),
      ...(point === '' ? {} : { point }),
    },
    honeypot: values.website,
  };
}

function validate(values: Values): FieldErrors {
  const errors: Partial<Record<FieldName, string>> = {};
  if (values.phone.trim().length < 5) errors.phone = 'Телефон для связи — минимум 5 знаков';
  if (values.email.trim() !== '' && !EMAIL_PATTERN.test(values.email.trim())) {
    errors.email = 'Некорректный адрес почты';
  }
  return errors;
}

function mapFieldErrors(details: Readonly<Record<string, string>>): FieldErrors {
  const mapped: Partial<Record<FieldName, string>> = {};
  for (const [field, text] of Object.entries(details)) {
    const target = LEAD_FIELDS[field];
    if (target !== undefined) mapped[target] = text;
  }
  return mapped;
}

function isFieldName(field: keyof Values): field is FieldName {
  return field === 'phone' || field === 'email' || field === 'telegram' || field === 'message';
}

/**
 * Форма заявки на `/request`: поля отправляются в серверный `/api/leads`,
 * который передаёт заявку в приём заявок w1do. Ключ платформы в браузер не попадает.
 */
export default function RequestForm({ city = null }: Props) {
  const [values, setValues] = useState<Values>(() => initialValues(city));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [formError, setFormError] = useState('');

  const update = (field: keyof Values, value: string): void => {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (!isFieldName(field)) return;
    setFieldErrors((previous) => {
      if (previous[field] === undefined) return previous;
      const rest = { ...previous };
      delete rest[field];
      return rest;
    });
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (status === 'sending') return;

    const errors = validate(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setStatus('error');
      setFormError('Проверьте выделенные поля и отправьте ещё раз.');
      return;
    }

    setStatus('sending');
    setFormError('');
    setFieldErrors({});
    try {
      await submitLead(buildLeadRequest(values));
      setStatus('success');
    } catch (error) {
      setStatus('error');
      setFormError(leadErrorMessage(error));
      if (error instanceof LeadSubmitError) setFieldErrors(mapFieldErrors(error.details));
    }
  };

  if (status === 'success') {
    return (
      <div className="request-form__success" role="status">
        <h2>Заявка отправлена</h2>
        <p>Заявка ушла в сервис. Свяжемся по указанному телефону, чтобы уточнить детали.</p>
        <div className="request-form__success-actions">
          <button
            type="button"
            className="request-form__secondary"
            onClick={() => {
              setValues(initialValues(city));
              setFieldErrors({});
              setFormError('');
              setStatus('idle');
            }}
          >
            Отправить ещё одну
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="request-form" method="POST" noValidate onSubmit={(event) => void submit(event)}>
      <div className="request-form__grid">
        <label className="request-form__field">
          <span>Ваше имя</span>
          <input
            type="text"
            name="name"
            autoComplete="name"
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </label>

        <label className="request-form__field">
          <span>Телефон</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel"
            required
            value={values.phone}
            placeholder="+7 999 000-00-00"
            onChange={(event) => update('phone', event.target.value)}
            aria-invalid={fieldErrors.phone !== undefined}
          />
          {fieldErrors.phone !== undefined ? <em>{fieldErrors.phone}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Почта</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            value={values.email}
            placeholder="you@example.ru"
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={fieldErrors.email !== undefined}
          />
          {fieldErrors.email !== undefined ? <em>{fieldErrors.email}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Telegram</span>
          <input
            type="text"
            name="telegram"
            autoComplete="off"
            value={values.telegram}
            placeholder="@nickname"
            onChange={(event) => update('telegram', event.target.value)}
            aria-invalid={fieldErrors.telegram !== undefined}
          />
          {fieldErrors.telegram !== undefined ? <em>{fieldErrors.telegram}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Город</span>
          <input
            type="text"
            name="city"
            autoComplete="address-level2"
            value={values.city}
            placeholder="Симферополь"
            onChange={(event) => update('city', event.target.value)}
          />
        </label>

        <label className="request-form__field">
          <span>Точка или АЗС</span>
          <input
            type="text"
            name="point"
            autoComplete="off"
            value={values.point}
            placeholder="Адрес, километр трассы или название АЗС"
            onChange={(event) => update('point', event.target.value)}
          />
        </label>

        <label className="request-form__field request-form__field--wide">
          <span>Что случилось</span>
          <textarea
            name="message"
            rows={4}
            value={values.message}
            placeholder="Марка авто, что нужно привезти или починить"
            onChange={(event) => update('message', event.target.value)}
            aria-invalid={fieldErrors.message !== undefined}
          />
          {fieldErrors.message !== undefined ? <em>{fieldErrors.message}</em> : null}
        </label>
      </div>

      <label className="request-form__trap" aria-hidden="true">
        <span>Сайт</span>
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => update('website', event.target.value)}
        />
      </label>

      {formError !== '' ? (
        <p className="request-form__error" role="alert">
          {formError}
        </p>
      ) : null}

      <button className="request-form__submit" type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Отправляем…' : 'Отправить заявку'}
      </button>
    </form>
  );
}
