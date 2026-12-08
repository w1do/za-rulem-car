import { useMemo, useState } from 'react';
import type { SubmitEvent } from 'react';
import { leadErrorMessage, leadMessage, leadRequestId, submitLead } from '@/lib/leads';
import './FuelDeliveryCalculator.css';

/** Тарифы калькулятора — из бандла живого сайта (`_astro/FuelDeliveryCalculator.*.js`). */
const SERVICE_PRICE = 4300;
const FUEL_PRICE_PER_LITER = 85;
const DISTANCE_PRICE_PER_KM = 330;
const MIN_LITERS = 1;
const MAX_LITERS = 100;
const MIN_DISTANCE_KM = 1;
const MAX_DISTANCE_KM = 50;
const DISCOUNT_FROM_LITERS = 60;
const DISCOUNT_RATE = 0.1;
const DEFAULT_LITERS = 20;
const DEFAULT_DISTANCE_KM = 5;
const LITER_PRESETS = [10, 20, 40, 60, 80, 100];

const FUEL_OPTIONS = [
  { slug: 'ai92', label: 'АИ-92', shortLabel: '92' },
  { slug: 'ai95', label: 'АИ-95', shortLabel: '95' },
] as const;

type FuelSlug = (typeof FUEL_OPTIONS)[number]['slug'];

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

interface Calculation {
  readonly fuelOption: (typeof FUEL_OPTIONS)[number];
  readonly safeLiters: number;
  readonly safeDistance: number;
  readonly fuelPrice: number;
  readonly departurePrice: number;
  readonly total: number;
  readonly discount: number;
}

function calculate(fuel: FuelSlug, liters: number, distance: number): Calculation {
  const safeLiters = clamp(Number.isFinite(liters) ? liters : MAX_LITERS, MIN_LITERS, MAX_LITERS);
  const fuelOption = FUEL_OPTIONS.find((option) => option.slug === fuel) ?? FUEL_OPTIONS[0];
  const fuelPrice = FUEL_PRICE_PER_LITER * safeLiters;
  const safeDistance = clamp(Number.isFinite(distance) ? distance : DEFAULT_DISTANCE_KM, MIN_DISTANCE_KM, MAX_DISTANCE_KM);
  const departurePrice = DISTANCE_PRICE_PER_KM * safeDistance;
  let total = SERVICE_PRICE + fuelPrice + departurePrice;
  let discount = 0;
  if (safeLiters >= DISCOUNT_FROM_LITERS) {
    discount = Math.round(DISCOUNT_RATE * total);
    total -= discount;
  }
  return { fuelOption, safeLiters, safeDistance, fuelPrice, departurePrice, total, discount };
}

type Status = 'idle' | 'loading' | 'success' | 'error';

/** Калькулятор доставки топлива: расчёт по тарифам старого сайта и заявка в /api/leads. */
export default function FuelDeliveryCalculator() {
  const [fuel, setFuel] = useState<FuelSlug>('ai92');
  const [liters, setLiters] = useState(DEFAULT_LITERS);
  const [distance, setDistance] = useState(DEFAULT_DISTANCE_KM);
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const result = useMemo(() => calculate(fuel, liters, distance), [fuel, liters, distance]);

  const setSafeLiters = (value: string): void => {
    const parsed = Number(value);
    setLiters(Number.isFinite(parsed) ? clamp(parsed, MIN_LITERS, MAX_LITERS) : MAX_LITERS);
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    const trimmed = phone.trim();
    if (trimmed === '') {
      setStatus('error');
      setError('Укажите номер телефона для связи.');
      return;
    }
    setStatus('loading');
    setError('');
    const subject = `Доставка бензина ${result.fuelOption.label}, ${result.safeLiters} л, выезд ${result.safeDistance} км — расчет ${money.format(result.total)}`;
    try {
      await submitLead({
        source: 'voice',
        requestId: leadRequestId(),
        subject,
        message: leadMessage(subject, [
          `Топливо: ${result.fuelOption.label}`,
          `Объём: ${result.safeLiters} л`,
          `Выезд: ${result.safeDistance} км`,
          `Стоимость расчёта: ${String(result.total)} ₽`,
          ...(result.discount > 0 ? [`Скидка за объём: ${String(result.discount)} ₽`] : []),
          'Услуга: toplivo',
          'Очередь: общая',
          'Предоплата: клиент отказался',
        ]),
        phone: trimmed,
        details: {
          service: 'toplivo',
          title: 'Заказать доставку бензина',
          queue_mode: 'standard',
          prepayment_status: 'skipped',
          fuel_type: result.fuelOption.slug,
          fuel_label: result.fuelOption.label,
          liters: result.safeLiters,
          distance_km: result.safeDistance,
          total_price: result.total,
          discount: result.discount,
        },
      });
      setStatus('success');
      setPhone('');
    } catch (submitError) {
      setStatus('error');
      setError(leadErrorMessage(submitError));
    }
  };

  return (
    <section className="fuel-calculator" aria-labelledby="fuel-calculator-title">
      <div className="fuel-calculator__content">
        <p className="fuel-calculator__eyebrow">Калькулятор доставки</p>
        <h2 id="fuel-calculator-title">Расчет стоимости доставки бензина</h2>
        <p className="fuel-calculator__lead">
          Тариф и объём сразу покажут предварительный итог с выездом, марку укажу в заявке.
        </p>

        <p className="fuel-calculator__heading">Какое топливо привезти</p>
        <div className="fuel-calculator__fuels" role="group" aria-label="Тип бензина">
          {FUEL_OPTIONS.map((option) => (
            <button
              key={option.slug}
              type="button"
              className={`fuel-calculator__fuel${fuel === option.slug ? ' fuel-calculator__fuel--active' : ''}`}
              aria-pressed={fuel === option.slug}
              onClick={() => {
                setFuel(option.slug);
              }}
            >
              <span>{option.label}</span>
              <strong>без отдельной доплаты</strong>
            </button>
          ))}
        </div>

        <div className="fuel-calculator__field">
          <div className="fuel-calculator__field-heading">
            <label htmlFor="fuel-liters">Сколько литров привезти</label>
            <output htmlFor="fuel-liters fuel-liters-range">{result.safeLiters} л</output>
          </div>
          <div className="fuel-calculator__volume">
            <input
              id="fuel-liters"
              type="number"
              min={MIN_LITERS}
              max={MAX_LITERS}
              step={1}
              value={liters}
              inputMode="numeric"
              aria-describedby="fuel-liters-help"
              onChange={(event) => {
                setSafeLiters(event.target.value);
              }}
            />
            <input
              id="fuel-liters-range"
              type="range"
              min={MIN_LITERS}
              max={MAX_LITERS}
              step={1}
              value={result.safeLiters}
              aria-label="Объём топлива в литрах"
              onChange={(event) => {
                setSafeLiters(event.target.value);
              }}
            />
          </div>
          <div className="fuel-calculator__presets" aria-label="Быстрый выбор объёма">
            {LITER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className={result.safeLiters === preset ? 'fuel-calculator__preset fuel-calculator__preset--active' : 'fuel-calculator__preset'}
                aria-pressed={result.safeLiters === preset}
                onClick={() => {
                  setLiters(preset);
                }}
              >
                {preset} л
              </button>
            ))}
          </div>
          <small id="fuel-liters-help">
            От {MIN_LITERS} до {MAX_LITERS} литров. От {DISCOUNT_FROM_LITERS} л — скидка 10%.
          </small>
        </div>

        <div className="fuel-calculator__field">
          <div className="fuel-calculator__field-heading">
            <label htmlFor="fuel-distance">Расстояние выезда</label>
            <output htmlFor="fuel-distance">{result.safeDistance} км</output>
          </div>
          <input
            id="fuel-distance"
            type="range"
            min={MIN_DISTANCE_KM}
            max={MAX_DISTANCE_KM}
            step={1}
            value={result.safeDistance}
            aria-describedby="fuel-distance-help"
            onChange={(event) => {
              const parsed = Number(event.target.value);
              setDistance(Number.isFinite(parsed) ? clamp(parsed, MIN_DISTANCE_KM, MAX_DISTANCE_KM) : DEFAULT_DISTANCE_KM);
            }}
          />
          <small id="fuel-distance-help">Каждый километр — {money.format(DISTANCE_PRICE_PER_KM)}.</small>
        </div>

        <div className="fuel-calculator__summary" aria-live="polite">
          <div className="fuel-calculator__total">
            <span>Предварительная стоимость</span>
            <strong>{money.format(result.total)}</strong>
            <small>
              {result.fuelOption.label} · {result.safeLiters} л · {result.safeDistance} км
            </small>
          </div>
          <ul className="fuel-calculator__breakdown">
            <li>
              <span>Подача и сервис</span>
              <b>{money.format(SERVICE_PRICE)}</b>
            </li>
            <li>
              <span>
                Топливо: {result.safeLiters} л × {money.format(FUEL_PRICE_PER_LITER)}
              </span>
              <b>{money.format(result.fuelPrice)}</b>
            </li>
            <li>
              <span>
                Выезд: {result.safeDistance} км × {money.format(DISTANCE_PRICE_PER_KM)}
              </span>
              <b>{money.format(result.departurePrice)}</b>
            </li>
            {result.discount > 0 ? (
              <li className="fuel-calculator__discount">
                <span>Скидка 10% (от {DISCOUNT_FROM_LITERS} л)</span>
                <b>-{money.format(result.discount)}</b>
              </li>
            ) : null}
          </ul>
          <p className="fuel-calculator__notice">
            Расчёт предварительный. Точную сумму фиксирую до выезда по адресу и объёму.
          </p>

          <form className="fuel-calculator__form" onSubmit={(event) => void submit(event)}>
            <label htmlFor="fuel-phone">Ваш номер телефона</label>
            <input
              id="fuel-phone"
              type="tel"
              autoComplete="tel"
              placeholder="+7 (___) ___-__-__"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
              }}
            />
            <button type="submit" className="fuel-calculator__submit" disabled={status === 'loading'}>
              {status === 'loading'
                ? 'Отправляю…'
                : `Заказать ${result.fuelOption.shortLabel} на ${String(result.safeLiters)} л`}
            </button>
            {status === 'success' ? (
              <p className="fuel-calculator__success" role="status">
                Заявка отправлена на подбор. Если подходящий курьер или исполнитель найдётся, он свяжется с вами.
              </p>
            ) : null}
            {status === 'error' ? (
              <p className="fuel-calculator__error" role="alert">
                {error}
              </p>
            ) : null}
          </form>
        </div>
      </div>
    </section>
  );
}
