import { useEffect, useState } from 'react';
import type { ChangeEvent, SubmitEvent } from 'react';
import { leadErrorMessage, leadMessage, leadRequestId, submitLead } from '@/lib/leads';
import './ContactForm.css';

const DEFAULT_MESSAGE = 'Клиент просит перезвонить.';
const CONTACTS_SUBJECT = 'Заявка со страницы контактов';
const COURIER_SUBJECT = 'Анкета курьера по доставке топлива';
const DEFAULT_PLACEHOLDER = 'Что случилось? Марка авто, адрес';
const COURIER_PLACEHOLDER = 'Город, автомобиль, сколько времени готовы уделять заявкам ежедневно';

interface Values {
  readonly fname: string;
  readonly lname: string;
  readonly email: string;
  readonly phone: string;
  readonly message: string;
  /** Ловушка для роботов: человек это поле не видит и не заполняет. */
  readonly company: string;
}

const EMPTY: Values = { fname: '', lname: '', email: '', phone: '', message: '', company: '' };

type Status = 'idle' | 'loading' | 'success' | 'error';

/**
 * Форма заявки со страницы контактов: поля и тексты старого сайта,
 * отправка — на `/api/leads`, который проксирует заявку в старое API.
 */
export default function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const [courier, setCourier] = useState(false);

  useEffect(() => {
    setCourier(new URLSearchParams(window.location.search).get('intent') === 'fuel-courier');
  }, []);

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const phone = values.phone.trim();
    if (phone === '') {
      setStatus('error');
      setError('Укажите номер телефона, чтобы я мог перезвонить.');
      return;
    }
    setStatus('loading');
    setError('');

    const firstName = values.fname.trim();
    const lastName = values.lname.trim();
    const fullName = [firstName, lastName].filter((part) => part !== '').join(' ');
    const intent = courier ? 'fuel-courier' : null;
    const subject = courier ? COURIER_SUBJECT : CONTACTS_SUBJECT;
    const email = values.email.trim();

    try {
      await submitLead({
        source: 'contacts',
        requestId: leadRequestId(),
        subject: fullName === '' ? subject : `${subject} — ${fullName}`,
        message: leadMessage(values.message.trim() === '' ? DEFAULT_MESSAGE : values.message.trim(), [
          fullName === '' ? null : `Имя: ${fullName}`,
          intent === null ? null : `Контекст обращения: ${intent}`,
        ]),
        phone,
        email: email === '' ? null : email,
        details: {
          first_name: firstName === '' ? null : firstName,
          last_name: lastName === '' ? null : lastName,
          intent,
        },
        honeypot: values.company,
      });
      setStatus('success');
      setValues(EMPTY);
    } catch (submitError) {
      setStatus('error');
      setError(leadErrorMessage(submitError));
    }
  };

  return (
    <form id="contactForm" className="contact-form" method="POST" noValidate onSubmit={(event) => void submit(event)}>
      <div className="contact-form__row">
        <label className="contact-form__field">
          <span className="visually-hidden">Имя</span>
          <input type="text" name="fname" placeholder="Имя" value={values.fname} onChange={handleChange} />
        </label>
        <label className="contact-form__field">
          <span className="visually-hidden">Фамилия</span>
          <input type="text" name="lname" placeholder="Фамилия" value={values.lname} onChange={handleChange} />
        </label>
      </div>
      <div className="contact-form__row">
        <label className="contact-form__field">
          <span className="visually-hidden">E-mail</span>
          <input type="email" name="email" placeholder="E-mail" value={values.email} onChange={handleChange} />
        </label>
        <label className="contact-form__field">
          <span className="visually-hidden">Телефон</span>
          <input
            type="text"
            name="phone"
            placeholder="Телефон"
            autoComplete="tel"
            required
            value={values.phone}
            onChange={handleChange}
          />
        </label>
      </div>
      <label className="contact-form__field">
        <span className="visually-hidden">Сообщение</span>
        <textarea
          name="message"
          rows={5}
          placeholder={courier ? COURIER_PLACEHOLDER : DEFAULT_PLACEHOLDER}
          value={values.message}
          onChange={handleChange}
        />
      </label>
      <label className="contact-form__trap" aria-hidden="true">
        <span>Компания</span>
        <input type="text" name="company" tabIndex={-1} autoComplete="off" value={values.company} onChange={handleChange} />
      </label>
      <button type="submit" className="contact-form__submit" disabled={status === 'loading'}>
        {status === 'loading' ? 'Отправляю…' : courier ? 'Отправить анкету' : 'Отправить заявку'}
      </button>
      {status === 'success' ? (
        <p className="contact-form__success" role="status">
          {courier
            ? 'Анкета отправлена! Мы рассмотрим информацию и свяжемся с вами.'
            : 'Заявка принята. Мы свяжемся с вами по указанным контактам.'}
        </p>
      ) : null}
      {status === 'error' ? (
        <p className="contact-form__error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
