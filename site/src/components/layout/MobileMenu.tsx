import { useEffect, useState } from 'react';
import type { MenuGroup } from '@/lib/navigation';
import { routes } from '@/lib/routes';
import './MobileMenu.css';

export interface MobileMenuProps {
  readonly groups: readonly MenuGroup[];
}

/** Мобильная навигация: тот же состав разделов, что в мега-меню. */
export default function MobileMenu({ groups }: MobileMenuProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  const close = (): void => {
    setOpen(false);
  };

  return (
    <div className="mobile-menu">
      <button
        type="button"
        className="mobile-menu__toggle"
        aria-expanded={open}
        aria-controls="mobile-menu-panel"
        onClick={() => {
          setOpen((value) => !value);
        }}
      >
        {open ? 'Закрыть' : 'Меню'}
      </button>
      {open ? (
        <div className="mobile-menu__panel" id="mobile-menu-panel">
          <a className="mobile-menu__cta" href={routes.contacts()} onClick={close}>
            Оставить заявку
          </a>
          {groups.map((group) => (
            <details className="mobile-menu__group" key={group.title}>
              <summary className="mobile-menu__summary">{group.title}</summary>
              <ul className="mobile-menu__links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} onClick={close}>
                      {link.label}
                    </a>
                  </li>
                ))}
                {group.more !== null ? (
                  <li>
                    <a className="mobile-menu__more" href={group.more.href} onClick={close}>
                      {group.more.label}
                    </a>
                  </li>
                ) : null}
              </ul>
            </details>
          ))}
        </div>
      ) : null}
    </div>
  );
}
