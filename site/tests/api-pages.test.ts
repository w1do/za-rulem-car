import { afterEach, describe, expect, it } from 'vitest';
import DriversPage from '../src/pages/drivers/index.astro';
import ExecutorPage from '../src/pages/drivers/[id].astro';
import CityDriversPage from '../src/pages/[city]/drivers.astro';
import LoginPage from '../src/pages/login.astro';
import AccountPage from '../src/pages/account.astro';
import CabinetPage from '../src/pages/cabinet.astro';
import {
  apiError,
  CITY_FIXTURE,
  EXECUTOR_FIXTURE,
  json,
  META_FIXTURE,
  PROFILE_FIXTURE,
  renderPage,
  routeFetch,
} from './helpers/api-page';

const CLIENT_REQUEST = {
  id: 7,
  service_type: 'fuel_delivery',
  lat: 55.7558,
  lon: 37.6173,
  urgency: 'standard',
  status: 'has_responses',
  created_at: '2026-12-08T10:00:00Z',
  responses_count: 1,
  is_masked: false,
  my_response_id: null,
  my_response_price_minor: null,
  contact_name: 'Иван',
  contact_phone: '+7 999 111-22-33',
  contact_email: 'ivan@example.ru',
  comment: 'Заглох на МКАД',
  urgency_amount_minor: 0,
  urgency_payment_status: 'not_required',
  payment_status: 'none',
  moderation_status: 'approved',
  moderation_reason: null,
  urgency_rule_version: null,
} as const;

const RESPONSE_ITEM = {
  id: 11,
  request_id: 7,
  executor_user_id: 2,
  executor_company_name: 'Топливо 24',
  executor_phone: '+7 999 000-11-22',
  message: 'Привезу АИ-95 за час',
  price_minor: 450000,
  status: 'pending',
  created_at: '2026-12-08T10:05:00Z',
} as const;

const EXECUTOR_REQUEST = {
  id: 8,
  service_type: 'tech_help',
  lat: 55.75,
  lon: 37.61,
  urgency: 'urgent',
  status: 'new',
  created_at: '2026-12-08T11:00:00Z',
  responses_count: 0,
  is_masked: false,
  my_response_id: null,
  my_response_price_minor: null,
  contact_name: 'Пётр',
  contact_phone: '+7 999 222-33-44',
  contact_email: null,
  comment: 'Не заводится',
} as const;

const ME = { id: 5, email: 'client@example.ru', roles: ['client'], is_verified: true } as const;

function catalogFetch(executors: unknown): ReturnType<typeof routeFetch> {
  return routeFetch({
    '/api/v1/public/meta': () => json(META_FIXTURE),
    '/api/v1/public/executors': () => json({ items: executors, total: Array.isArray(executors) ? executors.length : 1, page: 1, per_page: 12 }),
  });
}

afterEach(() => {
  delete process.env['API_BASE_URL'];
  delete process.env['CMS_BASE_URL'];
  delete process.env['CMS_API_KEY'];
  delete (globalThis as { fetch?: typeof fetch }).fetch;
});

describe('страница каталога /drivers', () => {
  it('рендерит карточки исполнителей из API', async () => {
    const html = await renderPage(DriversPage, {
      url: 'http://site.test/drivers?service=tech_help',
      fetch: catalogFetch([EXECUTOR_FIXTURE]),
    });
    expect(html).toContain('Топливо 24');
    expect(html).toContain('Принимает заявки');
    expect(html).toContain('Показать');
  });

  it('пустой список — пустое состояние, а не ошибка', async () => {
    const html = await renderPage(DriversPage, {
      url: 'http://site.test/drivers',
      fetch: catalogFetch([]),
    });
    expect(html).toContain('Исполнителей пока нет');
    expect(html).toContain('Оставить заявку');
  });

  it('ошибка API — экран с повтором', async () => {
    const html = await renderPage(DriversPage, {
      url: 'http://site.test/drivers',
      fetch: routeFetch({
        '/api/v1/public/meta': () => json(META_FIXTURE),
        '/api/v1/public/executors': () => apiError(500, 'internal', 'Сбой'),
      }),
    });
    expect(html).toContain('Ошибка на сервере');
    expect(html).toContain('Повторить');
  });
});

describe('карточка исполнителя /drivers/{id}', () => {
  it('рендерит описание и услуги', async () => {
    const html = await renderPage(ExecutorPage, {
      url: 'http://site.test/drivers/2',
      params: { id: '2' },
      fetch: routeFetch({
        '/api/v1/public/executors/2': () => json({ ...EXECUTOR_FIXTURE, description: 'Две бригады, выезд за час' }),
      }),
    });
    expect(html).toContain('Две бригады, выезд за час');
    expect(html).toContain('Доставка топлива');
    expect(html).toContain('Техпомощь на дороге');
  });
});

describe('городская страница /{city}/drivers', () => {
  it('берёт город из CMS и фильтрует API по русскому названию', async () => {
    let executorsUrl = '';
    const html = await renderPage(CityDriversPage, {
      url: 'http://site.test/moscow/drivers',
      params: { city: 'moscow' },
      cmsBaseUrl: 'http://cms.test',
      fetch: routeFetch({
        '/api/v1/content/cities': () => json({ data: [CITY_FIXTURE], meta: { last_page: 1 } }),
        '/api/v1/public/meta': () => json(META_FIXTURE),
        '/api/v1/public/executors': (url) => {
          executorsUrl = url.toString();
          return json({ items: [EXECUTOR_FIXTURE], total: 1, page: 1, per_page: 12 });
        },
      }),
    });
    expect(html).toContain('Доставка топлива в городе Москва');
    expect(html).toContain('Топливо 24');
    expect(new URL(executorsUrl).searchParams.get('city')).toBe('Москва');
  });

  it('пустой город — 200 с пустым состоянием', async () => {
    const html = await renderPage(CityDriversPage, {
      url: 'http://site.test/moscow/drivers',
      params: { city: 'moscow' },
      cmsBaseUrl: 'http://cms.test',
      fetch: routeFetch({
        '/api/v1/content/cities': () => json({ data: [CITY_FIXTURE], meta: { last_page: 1 } }),
        '/api/v1/public/meta': () => json(META_FIXTURE),
        '/api/v1/public/executors': () => json({ items: [], total: 0, page: 1, per_page: 12 }),
      }),
    });
    expect(html).toContain('В городе Москва пока нет исполнителей');
  });
});

describe('вход /login', () => {
  it('показывает форму запроса ссылки', async () => {
    const html = await renderPage(LoginPage, { url: 'http://site.test/login', fetch: catalogFetch([]) });
    expect(html).toContain('Получить ссылку');
    expect(html).toContain('Почта');
  });
});

describe('кабинет клиента /account', () => {
  const accountFetch = routeFetch({
    '/api/v1/auth/me': () => json(ME),
    '/api/v1/me/requests': () => json({ items: [CLIENT_REQUEST], total: 1 }),
    '/api/v1/me/requests/7': () => json(CLIENT_REQUEST),
    '/api/v1/me/requests/7/responses': () => json({ items: [RESPONSE_ITEM], total: 1 }),
  });

  it('рендерит список заявок со статусом', async () => {
    const html = await renderPage(AccountPage, { url: 'http://site.test/account', cookie: 'zr_session=token', fetch: accountFetch });
    expect(html).toContain('Мои заявки');
    expect(html).toContain('Заявка №7');
    expect(html).toContain('Есть отклики');
  });

  it('рендерит отклики и кнопку принятия', async () => {
    const html = await renderPage(AccountPage, {
      url: 'http://site.test/account?request=7',
      cookie: 'zr_session=token',
      fetch: accountFetch,
    });
    expect(html).toContain('Топливо 24');
    expect(html).toContain('Принять отклик');
    expect(html).toContain('Отменить заявку');
  });

  it('пустой список — приглашение создать заявку', async () => {
    const html = await renderPage(AccountPage, {
      url: 'http://site.test/account',
      cookie: 'zr_session=token',
      fetch: routeFetch({
        '/api/v1/auth/me': () => json(ME),
        '/api/v1/me/requests': () => json({ items: [], total: 0 }),
      }),
    });
    expect(html).toContain('Заявок пока нет');
  });
});

describe('кабинет исполнителя /cabinet', () => {
  function cabinetFetch(overrides: Record<string, () => Response> = {}): ReturnType<typeof routeFetch> {
    return routeFetch({
      '/api/v1/auth/me': () => json(ME),
      '/api/v1/executor/profile': () => json(PROFILE_FIXTURE),
      '/api/v1/executor/subscription': () => json({ plan_code: 'month', status: 'active', expires_at: '2027-01-01T00:00:00Z' }),
      '/api/v1/billing/plans': () =>
        json({ items: [{ code: 'month', name: 'Месяц', price_minor: 199000, currency: 'RUB', interval: 'month', features: ['Лента заявок'], is_active: true }] }),
      '/api/v1/executor/requests': () => json({ items: [EXECUTOR_REQUEST], total: 1 }),
      '/api/v1/me/responses': () => json({ items: [], total: 0 }),
      ...overrides,
    });
  }

  it('без профиля предлагает создать его', async () => {
    const html = await renderPage(CabinetPage, {
      url: 'http://site.test/cabinet',
      cookie: 'zr_session=token',
      fetch: cabinetFetch({
        '/api/v1/executor/profile': () => apiError(404, 'not_found', 'Профиль не найден'),
      }),
    });
    expect(html).toContain('Создать профиль исполнителя');
  });

  it('верификация на проверке — экран 403 вместо ленты', async () => {
    const html = await renderPage(CabinetPage, {
      url: 'http://site.test/cabinet',
      cookie: 'zr_session=token',
      fetch: cabinetFetch({
        '/api/v1/executor/profile': () => json({ ...PROFILE_FIXTURE, verification_status: 'pending' }),
      }),
    });
    expect(html).toContain('Верификация');
    expect(html).toContain('Лента заявок закрыта');
    expect(html).toContain('после верификации');
  });

  it('без подписки — экран 402 с тарифами', async () => {
    const html = await renderPage(CabinetPage, {
      url: 'http://site.test/cabinet',
      cookie: 'zr_session=token',
      fetch: cabinetFetch({
        '/api/v1/executor/subscription': () => json({ plan_code: null, status: 'none', expires_at: null }),
      }),
    });
    expect(html).toContain('(402)');
    expect(html).toContain('Месяц');
    expect(html).toContain('Оформить');
  });

  it('готовая лента рендерит заявки и отклики', async () => {
    const html = await renderPage(CabinetPage, {
      url: 'http://site.test/cabinet',
      cookie: 'zr_session=token',
      fetch: cabinetFetch(),
    });
    expect(html).toContain('Заявки в пуле');
    expect(html).toContain('Пётр');
    expect(html).toContain('Откликнуться');
    expect(html).toContain('История откликов');
  });
});
