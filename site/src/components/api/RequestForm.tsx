import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { createBrowserApi } from '@/lib/api/browser';
import type { CityChoice } from '@/lib/api/city-centers';
import { isApiError } from '@/lib/api/errors';
import { formatMoneyMinor, urgencyLabel } from '@/lib/api/labels';
import type { PublicMeta, ServiceType, UrgencyLevel } from '@/lib/api/types';
import './RequestForm.css';

export interface Props {
  meta: PublicMeta;
  cities: readonly CityChoice[];
  signedIn: boolean;
  initialService?: ServiceType | undefined;
}

interface Values {
  serviceType: ServiceType;
  urgency: UrgencyLevel;
  city: string;
  lat: string;
  lon: string;
  name: string;
  phone: string;
  email: string;
  comment: string;
}

type FieldErrors = Readonly<Record<string, string>>;

const FIELD_NAMES: Readonly<Record<string, keyof Values>> = {
  service_type: 'serviceType',
  urgency: 'urgency',
  contact_name: 'name',
  contact_phone: 'phone',
  contact_email: 'email',
  comment: 'comment',
  lat: 'lat',
  lon: 'lon',
};

function initialValues(meta: PublicMeta, initialService?: ServiceType): Values {
  const first = meta.service_types[0]?.value;
  const fallback: ServiceType = first === 'tech_help' ? 'tech_help' : 'fuel_delivery';
  return {
    serviceType: initialService ?? fallback,
    urgency: 'standard',
    city: '',
    lat: '',
    lon: '',
    name: '',
    phone: '',
    email: '',
    comment: '',
  };
}

function isLatitude(value: string): boolean {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isFinite(parsed) && parsed >= -90 && parsed <= 90;
}

function isLongitude(value: string): boolean {
  const parsed = Number(value);
  return value.trim() !== '' && Number.isFinite(parsed) && parsed >= -180 && parsed <= 180;
}

/** Форма заявки: клиентский остров, ходит через same-origin прокси `/api/platform`. */
export default function RequestForm({ meta, cities, signedIn, initialService }: Props) {
  const [values, setValues] = useState<Values>(() => initialValues(meta, initialService));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<number | null>(null);

  const city = cities.find((item) => item.value === values.city) ?? null;
  const urgencyOption = meta.urgency_levels.find((item) => item.value === values.urgency);

  const clearFieldError = (key: keyof Values): void => {
    setFieldErrors((previous) => {
      const fieldName = Object.entries(FIELD_NAMES).find(([, target]) => target === key)?.[0];
      if (fieldName === undefined || previous[fieldName] === undefined) return previous;
      const rest = { ...previous };
      delete rest[fieldName];
      return rest;
    });
  };

  const update = (key: keyof Values, value: string): void => {
    setValues((previous) => ({ ...previous, [key]: value }));
    clearFieldError(key);
  };

  const chooseCity = (value: string): void => {
    const selected = cities.find((item) => item.value === value);
    setValues((previous) => ({
      ...previous,
      city: value,
      lat: selected?.lat === null || selected?.lat === undefined ? previous.lat : String(selected.lat),
      lon: selected?.lon === null || selected?.lon === undefined ? previous.lon : String(selected.lon),
    }));
    clearFieldError('lat');
    clearFieldError('lon');
  };

  const validate = (): FieldErrors => {
    const errors: Record<string, string> = {};
    if (values.name.trim().length < 2) errors['contact_name'] = 'Как к вам обращаться — минимум 2 знака';
    if (values.phone.trim().length < 5) errors['contact_phone'] = 'Телефон для связи — минимум 5 знаков';
    if (values.email.trim() !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      errors['contact_email'] = 'Некорректный адрес почты';
    }
    if (!isLatitude(values.lat)) errors['lat'] = 'Широта от -90 до 90';
    if (!isLongitude(values.lon)) errors['lon'] = 'Долгота от -180 до 180';
    return errors;
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Проверьте выделенные поля и отправьте ещё раз.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
    try {
      const created = await createBrowserApi().createRequest({
        service_type: values.serviceType,
        urgency: values.urgency,
        lat: Number(values.lat),
        lon: Number(values.lon),
        contact_name: values.name.trim(),
        contact_phone: values.phone.trim(),
        contact_email: values.email.trim() === '' ? null : values.email.trim(),
        comment: values.comment.trim() === '' ? null : values.comment.trim(),
      });
      setCreatedId(created.id);
    } catch (error) {
      if (isApiError(error)) {
        const fromApi = error.fieldErrors;
        if (Object.keys(fromApi).length > 0) {
          const mapped: Record<string, string> = {};
          for (const [field, message] of Object.entries(fromApi)) {
            const target = FIELD_NAMES[field];
            mapped[target === undefined ? field : String(target)] = message;
          }
          setFieldErrors(mapped);
          setFormError('API отклонил часть полей — проверьте их и отправьте снова.');
        } else if (error.status === 429) {
          setFormError(
            error.retryAfterSeconds === null
              ? 'Слишком много заявок подряд. Подождите минуту и отправьте ещё раз.'
              : `Слишком много заявок подряд. Повторите через ${String(error.retryAfterSeconds)} с.`,
          );
        } else if (error.status >= 500 || error.isTransport) {
          setFormError('Сервис заявок временно недоступен. Попробуйте ещё раз через минуту.');
        } else {
          setFormError(error.message);
        }
      } else {
        setFormError('Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (createdId !== null) {
    return (
      <div className="request-form__success" role="status">
        <h2>Заявка №{createdId} создана</h2>
        <p>
          Исполнители увидят её в ленте и смогут откликнуться. Следить за откликами можно в кабинете —
          вход по ссылке на почту.
        </p>
        <div className="request-form__success-actions">
          <a className="request-form__link" href="/account">Открыть кабинет</a>
          <button type="button" className="request-form__secondary" onClick={() => setCreatedId(null)}>
            Создать ещё одну
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="request-form" method="POST" noValidate onSubmit={(event) => void submit(event)}>
      {signedIn ? <p className="request-form__signed-in">Вы вошли: заявка привяжется к вашему кабинету.</p> : null}

      <div className="request-form__grid">
        <label className="request-form__field">
          <span>Услуга</span>
          <select value={values.serviceType} onChange={(event) => update('serviceType', event.target.value)}>
            {meta.service_types.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
          {fieldErrors['service_type'] !== undefined ? <em>{fieldErrors['service_type']}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Срочность</span>
          <select value={values.urgency} onChange={(event) => update('urgency', event.target.value)}>
            {meta.urgency_levels.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
                {item.amount_minor > 0 ? ` (+${formatMoneyMinor(item.amount_minor)})` : ''}
              </option>
            ))}
          </select>
          {urgencyOption !== undefined && urgencyOption.amount_minor > 0 ? (
            <em className="request-form__hint">
              Надбавка за {urgencyLabel(urgencyOption.value as UrgencyLevel).toLowerCase()} срочность —
              {` ${formatMoneyMinor(urgencyOption.amount_minor)}`}
            </em>
          ) : null}
        </label>

        <label className="request-form__field">
          <span>Город</span>
          <select value={values.city} onChange={(event) => chooseCity(event.target.value)}>
            <option value="">Выберите город</option>
            {cities.map((item) => (
              <option key={item.value} value={item.value}>{item.label}</option>
            ))}
          </select>
          {city === null ? (
            <em className="request-form__hint">Город подставит координаты центра — точку можно поправить.</em>
          ) : null}
        </label>

        <label className="request-form__field">
          <span>Широта</span>
          <input
            type="text"
            inputMode="decimal"
            value={values.lat}
            placeholder="55.7558"
            onChange={(event) => update('lat', event.target.value)}
            aria-invalid={fieldErrors['lat'] !== undefined}
          />
          {fieldErrors['lat'] !== undefined ? <em>{fieldErrors['lat']}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Долгота</span>
          <input
            type="text"
            inputMode="decimal"
            value={values.lon}
            placeholder="37.6173"
            onChange={(event) => update('lon', event.target.value)}
            aria-invalid={fieldErrors['lon'] !== undefined}
          />
          {fieldErrors['lon'] !== undefined ? <em>{fieldErrors['lon']}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Ваше имя</span>
          <input
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(event) => update('name', event.target.value)}
            aria-invalid={fieldErrors['contact_name'] !== undefined}
          />
          {fieldErrors['contact_name'] !== undefined ? <em>{fieldErrors['contact_name']}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Телефон</span>
          <input
            type="tel"
            autoComplete="tel"
            value={values.phone}
            placeholder="+7 999 000-00-00"
            onChange={(event) => update('phone', event.target.value)}
            aria-invalid={fieldErrors['contact_phone'] !== undefined}
          />
          {fieldErrors['contact_phone'] !== undefined ? <em>{fieldErrors['contact_phone']}</em> : null}
        </label>

        <label className="request-form__field">
          <span>Почта для доступа к кабинету</span>
          <input
            type="email"
            autoComplete="email"
            value={values.email}
            placeholder="you@example.ru"
            onChange={(event) => update('email', event.target.value)}
            aria-invalid={fieldErrors['contact_email'] !== undefined}
          />
          {fieldErrors['contact_email'] !== undefined ? <em>{fieldErrors['contact_email']}</em> : null}
        </label>

        <label className="request-form__field request-form__field--wide">
          <span>Что случилось</span>
          <textarea
            rows={4}
            value={values.comment}
            placeholder="Марка авто, адрес, что нужно привезти или починить"
            onChange={(event) => update('comment', event.target.value)}
          />
          {fieldErrors['comment'] !== undefined ? <em>{fieldErrors['comment']}</em> : null}
        </label>
      </div>

      {formError !== '' ? <p className="request-form__error" role="alert">{formError}</p> : null}

      <button className="request-form__submit" type="submit" disabled={submitting}>
        {submitting ? 'Отправляем…' : 'Создать заявку'}
      </button>
    </form>
  );
}
