import { useState } from 'react';
import './ServicesCarousels.css';

/** Карточка услуги: всё, что нужно для ленты, готовит Astro-секция. */
export interface ServiceCard {
  readonly slug: string;
  readonly title: string;
  /** Таблетка-тег: название ветки услуги из CMS. */
  readonly tag: string;
  readonly note: string | null;
  readonly price: string | null;
  readonly href: string | null;
  /** Крупный декоративный индекс вида «01». */
  readonly index: string;
  readonly imageSrc: string;
  readonly imageWidth: number;
  readonly imageHeight: number;
}

export interface ServiceRow {
  readonly label: string;
  readonly direction: 'right' | 'left';
  readonly items: readonly ServiceCard[];
}

export interface Props {
  readonly rows: readonly ServiceRow[];
}

/** Стрелка ↗ в сетке 24×24, как в наборе иконок: штрих 1.5, currentColor. */
function ArrowUpRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M6.5 17.5 17.5 6.5" />
      <path d="M8.6 6.5h8.9v8.9" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9 6.4 17.4 12 9 17.6z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M9.5 6.5v11M14.5 6.5v11" />
    </svg>
  );
}

/**
 * Две ленты услуг в разные стороны. Движение — CSS-анимацией по списку,
 * продублированному для бесшовности; React нужен только для паузы:
 * без неё на сайте нельзя остановить движение карточек. При включённом
 * уменьшении движения анимация и кнопки выключаются, лента листается руками.
 */
export default function ServicesCarousels({ rows }: Props) {
  const [paused, setPaused] = useState(false);
  const counter = rows[0]?.items.length ?? 0;

  return (
    <div className={`services-carousel${paused ? ' services-carousel--paused' : ''}`}>
      {rows.map((row) => (
        <div className="services-carousel__row" key={row.label}>
          <div className="services-carousel__viewport">
            <ul
              className={`services-carousel__track services-carousel__track--${row.direction}`}
              aria-label={row.label}
            >
              {row.items.map((item) => (
                <li className="services-carousel__cell" key={item.slug}>
                  <ServiceCardView item={item} />
                </li>
              ))}
              {row.items.map((item) => (
                <li className="services-carousel__cell" key={`${item.slug}-clone`} aria-hidden="true">
                  <ServiceCardView item={item} duplicate />
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}

      <div className="services-carousel__controls" role="group" aria-label="Движение лент услуг">
        <button
          type="button"
          className="services-carousel__control"
          aria-label="Запустить движение"
          disabled={!paused}
          onClick={() => setPaused(false)}
        >
          <PlayIcon />
        </button>
        <button
          type="button"
          className="services-carousel__control services-carousel__control--accent"
          aria-label="Остановить движение"
          disabled={paused}
          onClick={() => setPaused(true)}
        >
          <PauseIcon />
        </button>
        <span className="services-carousel__counter" aria-hidden="true">
          {`/${String(counter).padStart(2, '0')}`}
        </span>
      </div>
    </div>
  );
}

/**
 * Карточка ленты. В дубле ленты (`duplicate`) ссылка не фокусируется: дубль
 * скрыт от дерева доступности, и фокус не должен уходить в невидимую копию.
 */
function ServiceCardView({
  item,
  duplicate = false,
}: {
  readonly item: ServiceCard;
  readonly duplicate?: boolean;
}) {
  const body = (
    <>
      <span className="services-carousel__media" aria-hidden="true">
        <img
          src={item.imageSrc}
          alt=""
          width={item.imageWidth}
          height={item.imageHeight}
          loading="lazy"
          decoding="async"
        />
      </span>
      <span className="services-carousel__arrow" aria-hidden="true">
        <ArrowUpRight />
      </span>
      <span className="services-carousel__tag">{item.tag}</span>
      <span className="services-carousel__head">
        <span className="services-carousel__title">{item.title}</span>
        <span className="services-carousel__index" aria-hidden="true">
          {item.index}
        </span>
      </span>
      {item.note === null ? null : <span className="services-carousel__note">{item.note}</span>}
      {item.price === null ? null : <span className="services-carousel__price">{item.price}</span>}
    </>
  );

  return item.href === null ? (
    <span className="services-carousel__card">{body}</span>
  ) : (
    <a className="services-carousel__card" href={item.href} tabIndex={duplicate ? -1 : undefined}>
      {body}
    </a>
  );
}
