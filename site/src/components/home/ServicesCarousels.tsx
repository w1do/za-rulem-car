import { useState } from 'react';
import './ServicesCarousels.css';

/** Карточка услуги: всё, что нужно для ленты, готовит Astro-секция. */
export interface ServiceCard {
  readonly slug: string;
  readonly title: string;
  readonly note: string | null;
  readonly price: string | null;
  readonly href: string | null;
  readonly iconSrc: string;
  readonly iconAlt: string;
}

export interface ServiceRow {
  readonly label: string;
  readonly direction: 'right' | 'left';
  readonly items: readonly ServiceCard[];
}

export interface Props {
  readonly rows: readonly ServiceRow[];
}

/**
 * Две ленты услуг в разные стороны. Движение — CSS-анимацией по списку,
 * продублированному для бесшовности; React нужен только для паузы:
 * без неё на сайте нельзя остановить движение карточек.
 */
export default function ServicesCarousels({ rows }: Props) {
  const [paused, setPaused] = useState(false);

  return (
    <div className={`services-carousel${paused ? ' services-carousel--paused' : ''}`}>
      <div className="services-carousel__controls">
        <button
          type="button"
          className="services-carousel__toggle"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? 'Запустить движение' : 'Остановить движение'}
        </button>
      </div>

      {rows.map((row) => (
        <div className="services-carousel__row" key={row.label}>
          <p className="services-carousel__label">{row.label}</p>
          <div className="services-carousel__viewport">
            <ul className={`services-carousel__track services-carousel__track--${row.direction}`}>
              {row.items.map((item) => (
                <li className="services-carousel__cell" key={item.slug}>
                  <ServiceCardView item={item} />
                </li>
              ))}
              {row.items.map((item) => (
                <li className="services-carousel__cell" key={`${item.slug}-clone`} aria-hidden="true">
                  <ServiceCardView item={item} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}

function ServiceCardView({ item }: { readonly item: ServiceCard }) {
  const body = (
    <>
      <span className="services-carousel__icon">
        <img src={item.iconSrc} alt={item.iconAlt} width={32} height={32} loading="lazy" decoding="async" />
      </span>
      <span className="services-carousel__text">
        <span className="services-carousel__title">{item.title}</span>
        {item.note !== null ? <span className="services-carousel__note">{item.note}</span> : null}
        {item.price !== null ? <span className="services-carousel__price">{item.price}</span> : null}
      </span>
    </>
  );

  return item.href === null ? (
    <div className="services-carousel__card">{body}</div>
  ) : (
    <a className="services-carousel__card" href={item.href}>
      {body}
    </a>
  );
}
