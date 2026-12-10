import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, SubmitEvent } from 'react';
import { LeadSubmitError, leadErrorMessage, submitLead } from '@/lib/leads';
import {
  MAP_LEAD_CHIPS,
  appendProblem,
  buildMapLeadRequest,
  leadServerErrorText,
  mapLeadServerErrors,
  validateMapLead,
} from '@/lib/map-lead';
import type { MapLeadErrors, MapLeadField, MapLeadFields } from '@/lib/map-lead';
import { formatCoords } from '@/lib/nearby';
import type { GeoPoint, NearbyPartner } from '@/lib/nearby';
import { PHONE_MASK, formatPhone } from '@/lib/phone-mask';
import './MapLeadDialog.css';

export interface Props {
  readonly open: boolean;
  /** Выбранная на карте точка: адрес в поле, координаты только для чтения. */
  readonly point: GeoPoint | null;
  readonly address: string | null;
  readonly city: string | null;
  /** Сервис из карточки: предвыбран в заявке, пока человек его не убрал. */
  readonly partner: NearbyPartner | null;
  readonly privacyHref: string;
  readonly botHref: string;
  readonly onClose: () => void;
  readonly onRemovePartner: () => void;
  /** Та же геолокация, что у кнопки карты: точка обновится и в форме. */
  readonly onLocate: () => Promise<GeoPoint | null>;
}

type Status = 'idle' | 'sending' | 'success' | 'error';

interface Values {
  readonly name: string;
  readonly phone: string;
  readonly contact: string;
  readonly problem: string;
  readonly address: string;
  readonly consent: boolean;
  /** Ловушка для роботов: человек это поле не видит. */
  readonly website: string;
}

function autoAddress(point: GeoPoint | null, address: string | null): string {
  if (address !== null && address !== '') return address;
  return point === null ? '' : formatCoords(point);
}

function initialValues(point: GeoPoint | null, address: string | null): Values {
  return {
    name: '',
    phone: '',
    contact: '',
    problem: '',
    address: autoAddress(point, address),
    consent: false,
    website: '',
  };
}

function fieldsOf(
  values: Values,
  point: GeoPoint | null,
  city: string | null,
  partner: NearbyPartner | null,
): MapLeadFields {
  return {
    name: values.name,
    phone: values.phone,
    contact: values.contact,
    problem: values.problem,
    address: values.address,
    point,
    city,
    partner:
      partner === null
        ? null
        : { slug: partner.slug, name: partner.name, discount: partner.discount },
    honeypot: values.website,
  };
}

/**
 * Модалка заявки с карты: нативный `<dialog>` — фокус-ловушку и Esc берёт на
 * себя браузер. Поля уходят в `/api/leads` через `buildMapLeadRequest`, поэтому
 * текст заявки и её details собираются одной чистой функцией.
 */
export default function MapLeadDialog({
  open,
  point,
  address,
  city,
  partner,
  privacyHref,
  botHref,
  onClose,
  onRemovePartner,
  onLocate,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const autoRef = useRef<string>(autoAddress(point, address));

  const [values, setValues] = useState<Values>(() => initialValues(point, address));
  const [status, setStatus] = useState<Status>('idle');
  const [leadId, setLeadId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<MapLeadErrors>({});
  const [locating, setLocating] = useState(false);

  const pointKey = point === null ? '' : formatCoords(point);

  const setValue = <K extends keyof Values>(field: K, value: Values[K]): void => {
    setValues((previous) => ({ ...previous, [field]: value }));
  };

  const clearFieldError = (field: MapLeadField): void => {
    setFieldErrors((previous) => {
      if (previous[field] === undefined) return previous;
      const rest = { ...previous };
      delete rest[field];
      return rest;
    });
  };

  const update = (field: MapLeadField, value: string): void => {
    setValue(field, value);
    clearFieldError(field);
  };

  /**
   * Открытие: чистая форма, нативный `showModal` (он же даёт инертность фона)
   * и фокус на первое поле — уже после того, как форма перерисовалась.
   */
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return undefined;
    if (!open) {
      if (dialog.open) dialog.close();
      return undefined;
    }

    setValues(initialValues(point, address));
    autoRef.current = autoAddress(point, address);
    setStatus('idle');
    setLeadId(null);
    setFormError('');
    setFieldErrors({});
    if (!dialog.open) dialog.showModal();

    const frame = window.requestAnimationFrame(() => nameRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog === null) return undefined;
    const handleClose = (): void => onClose();
    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [onClose]);

  // Адрес обновляем сами, пока человек не начал править его руками.
  useEffect(() => {
    const next = autoAddress(point, address);
    setValues((previous) =>
      previous.address === autoRef.current ? { ...previous, address: next } : previous,
    );
    autoRef.current = next;
  }, [pointKey, address]);

  const locate = async (): Promise<void> => {
    setLocating(true);
    try {
      await onLocate();
    } finally {
      setLocating(false);
    }
  };

  /** Фокус на первое поле с отказом — после перерисовки, когда `aria-invalid` уже стоит. */
  const focusInvalid = (): void => {
    window.requestAnimationFrame(() => {
      dialogRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (status === 'sending') return;

    const fields = fieldsOf(values, point, city, partner);
    const errors = validateMapLead(fields, values.consent);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Проверьте выделенные поля и отправьте ещё раз.');
      focusInvalid();
      return;
    }

    setStatus('sending');
    setFormError('');
    setFieldErrors({});
    try {
      const id = await submitLead(buildMapLeadRequest(fields));
      setLeadId(id);
      setStatus('success');
    } catch (error) {
      setStatus('error');
      if (!(error instanceof LeadSubmitError)) {
        setFormError(leadErrorMessage(error));
        return;
      }
      const failure = mapLeadServerErrors(error.details);
      const text = leadServerErrorText(failure);
      setFieldErrors(failure.fields);
      setFormError(text === '' ? leadErrorMessage(error) : text);
      focusInvalid();
    }
  };

  const close = (): void => {
    dialogRef.current?.close();
  };

  const onDialogClick = (event: MouseEvent<HTMLDialogElement>): void => {
    if (event.target !== event.currentTarget) return;
    close();
  };

  const error = (field: MapLeadField): string | undefined => fieldErrors[field];
  const fieldProps = (
    field: MapLeadField,
    id: string,
  ): { 'aria-invalid': boolean; 'aria-describedby': string | undefined } => ({
    'aria-invalid': error(field) !== undefined,
    'aria-describedby': error(field) === undefined ? undefined : id,
  });

  return (
    <dialog
      ref={dialogRef}
      className="map-dialog"
      aria-labelledby="map-lead-title"
      onClick={onDialogClick}
    >
      <div className="map-dialog__sheet">
        {status === 'success' ? (
          <div className="map-dialog__done" role="status">
            <h2 className="map-dialog__title" id="map-lead-title">
              Заявка принята
            </h2>
            {leadId === null ? null : <p className="map-dialog__done-id">Номер заявки: {leadId}</p>}
            <p className="map-dialog__done-text">Мы свяжемся с вами по указанным контактам.</p>
            <a className="map-dialog__done-link" href={botHref} target="_blank" rel="noopener noreferrer">
              Написать в боте
            </a>
            <button type="button" className="map-dialog__submit" onClick={close}>
              Закрыть
            </button>
          </div>
        ) : (
          <form className="map-dialog__form" method="POST" noValidate onSubmit={(event) => void submit(event)}>
            <div className="map-dialog__head">
              <h2 className="map-dialog__title" id="map-lead-title">
                Заявка на помощь
              </h2>
              <button
                type="button"
                className="map-dialog__close"
                aria-label="Закрыть окно заявки"
                onClick={close}
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>

            <div className="map-dialog__grid">
              <label className="map-dialog__field">
                <span className="map-dialog__label">
                  Имя <span aria-hidden="true">*</span>
                </span>
                <input
                  ref={nameRef}
                  type="text"
                  name="name"
                  autoComplete="name"
                  value={values.name}
                  onChange={(event) => update('name', event.target.value)}
                  {...fieldProps('name', 'map-lead-name-error')}
                />
                {error('name') !== undefined ? (
                  <span className="map-dialog__error" id="map-lead-name-error">
                    {error('name')}
                  </span>
                ) : null}
              </label>

              <label className="map-dialog__field">
                <span className="map-dialog__label">
                  Телефон <span aria-hidden="true">*</span>
                </span>
                <input
                  type="tel"
                  name="phone"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={PHONE_MASK}
                  value={values.phone}
                  onChange={(event) => update('phone', formatPhone(event.target.value))}
                  {...fieldProps('phone', 'map-lead-phone-error')}
                />
                {error('phone') !== undefined ? (
                  <span className="map-dialog__error" id="map-lead-phone-error">
                    {error('phone')}
                  </span>
                ) : null}
              </label>

              <label className="map-dialog__field map-dialog__field--wide">
                <span className="map-dialog__label">Telegram или почта</span>
                <input
                  type="text"
                  name="contact"
                  autoComplete="off"
                  placeholder="@ник или name@example.ru"
                  value={values.contact}
                  onChange={(event) => update('contact', event.target.value)}
                  {...fieldProps('contact', 'map-lead-contact-error')}
                />
                {error('contact') !== undefined ? (
                  <span className="map-dialog__error" id="map-lead-contact-error">
                    {error('contact')}
                  </span>
                ) : null}
              </label>

              <label className="map-dialog__field map-dialog__field--wide">
                <span className="map-dialog__label">
                  Что случилось <span aria-hidden="true">*</span>
                </span>
                <textarea
                  name="problem"
                  rows={4}
                  placeholder="Марка авто и что нужно: привезти топливо, прикурить, эвакуатор"
                  value={values.problem}
                  onChange={(event) => update('problem', event.target.value)}
                  {...fieldProps('problem', 'map-lead-problem-error')}
                />
                {error('problem') !== undefined ? (
                  <span className="map-dialog__error" id="map-lead-problem-error">
                    {error('problem')}
                  </span>
                ) : null}
              </label>
            </div>

            <div className="map-dialog__chips" role="group" aria-label="Частые ситуации">
              {MAP_LEAD_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  className="map-dialog__chip"
                  onClick={() => update('problem', appendProblem(values.problem, chip))}
                >
                  {chip}
                </button>
              ))}
            </div>

            <fieldset className="map-dialog__location">
              <legend className="map-dialog__label">Местоположение</legend>
              <label className="map-dialog__field">
                <span className="map-dialog__label">Адрес</span>
                <input
                  type="text"
                  name="address"
                  autoComplete="street-address"
                  placeholder="Город, улица, дом или километр трассы"
                  value={values.address}
                  onChange={(event) => setValue('address', event.target.value)}
                />
              </label>
              <p className="map-dialog__coords">
                Координаты: {point === null ? 'точка не выбрана' : formatCoords(point)}
              </p>
              <button
                type="button"
                className="map-dialog__locate"
                onClick={() => void locate()}
                disabled={locating}
              >
                {locating ? 'Определяем…' : 'Определить моё местоположение'}
              </button>
            </fieldset>

            {partner !== null ? (
              <div className="map-dialog__partner">
                <div>
                  <p className="map-dialog__partner-name">{partner.name}</p>
                  {partner.discount !== null ? (
                    <p className="map-dialog__partner-discount">{partner.discount}</p>
                  ) : null}
                </div>
                <button type="button" className="map-dialog__partner-remove" onClick={onRemovePartner}>
                  Убрать
                </button>
              </div>
            ) : null}

            <label className="map-dialog__consent">
              <input
                type="checkbox"
                name="consent"
                checked={values.consent}
                onChange={(event) => {
                  setValue('consent', event.target.checked);
                  clearFieldError('consent');
                }}
                {...fieldProps('consent', 'map-lead-consent-error')}
              />
              <span>
                Согласен на обработку персональных данных в соответствии с{' '}
                <a href={privacyHref} target="_blank" rel="noopener noreferrer">
                  политикой конфиденциальности
                </a>
              </span>
            </label>
            {error('consent') !== undefined ? (
              <p className="map-dialog__error" id="map-lead-consent-error">
                {error('consent')}
              </p>
            ) : null}

            <label className="map-dialog__trap" aria-hidden="true">
              <span>Сайт</span>
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={values.website}
                onChange={(event) => setValue('website', event.target.value)}
              />
            </label>

            {formError !== '' ? (
              <p className="map-dialog__form-error" role="alert">
                {formError}
              </p>
            ) : null}

            <button className="map-dialog__submit" type="submit" disabled={status === 'sending'}>
              {status === 'sending' ? (
                <>
                  <span className="map-dialog__spinner" aria-hidden="true" />
                  Отправляем…
                </>
              ) : (
                'Отправить заявку'
              )}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
