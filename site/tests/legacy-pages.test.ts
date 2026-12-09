import { describe, expect, it } from 'vitest';
import { makeCity } from './fixtures/cms';
import { azsKindPageMeta, chatCityPageMeta, chatFuelPageMeta, queueCityPageMeta } from '../src/lib/legacy/page-meta';
import { findAzsKind, findChatFuel } from '../src/lib/legacy/dictionaries';
import { isAzsKindIndexable, metaRobots } from '../src/lib/indexability';
import { routes } from '../src/lib/routes';
import type { City } from '../src/lib/cms/types';

const yekaterinburg: City = {
  ...makeCity('yekaterinburg', 'Екатеринбург', 1_544_376),
  region_name: 'Свердловская область',
  federal_district: 'Уральский',
};

const fuel = findChatFuel('ai95');
const kind = findAzsKind('dorogie-zapravki');

describe('метатеги динамических разделов', () => {
  it('городской чат: title, description и H1 как на живом сайте', () => {
    const meta = chatCityPageMeta(yekaterinburg);
    expect(meta.title).toBe(
      'Чат водителей Екатеринбурга: цены на бензин и очереди на АЗС — Свердловская область',
    );
    expect(meta.description).toBe(
      'Живой чат водителей Екатеринбурга (Свердловская область, Уральский федеральный округ): где сейчас есть бензин и дизель, актуальные цены на топливо и очереди на АЗС в реальном времени.',
    );
    expect(meta.h1).toBe('Чат водителей Екатеринбург: обстановка на АЗС, цены и очереди');
  });

  it('чат по марке топлива описывает марку и город', () => {
    expect(fuel).not.toBeNull();
    const meta = chatFuelPageMeta(yekaterinburg, fuel!);
    expect(meta.title).toBe('Чат водителей: где есть АИ-95 в Екатеринбурге сейчас');
    expect(meta.description).toContain('на каких АЗС в Екатеринбурге сейчас есть АИ-95');
    expect(meta.h1).toBe('Чат водителей Екатеринбурга: наличие АИ-95 на АЗС и очереди');
  });

  it('canonical — абсолютный адрес шаблона без завершающего слэша', () => {
    for (const path of [
      routes.chatCity('yekaterinburg'),
      routes.chatCityFuel('yekaterinburg', 'ai95'),
      routes.azsKind('yekaterinburg', 'dorogie-zapravki'),
      routes.cityQueues('yekaterinburg'),
      routes.chat(),
    ]) {
      expect(path.startsWith('/')).toBe(true);
      expect(path.endsWith('/')).toBe(false);
    }
  });

  it('рейтинг АЗС: заголовки вида и noindex, как на живом сайте', () => {
    expect(kind).not.toBeNull();
    const meta = azsKindPageMeta(yekaterinburg, kind!);
    expect(meta.title).toBe('Где дорогой бензин в Екатеринбурге: АЗС АИ-92, АИ-95, АИ-100, ДТ');
    expect(meta.h1).toBe('Самые дорогие заправки в Екатеринбурге');
    expect(isAzsKindIndexable()).toBe(false);
    expect(metaRobots(isAzsKindIndexable())).toBe('noindex, follow');
  });

  it('очереди на АЗС: title и H1 совпадают с живой страницей', () => {
    const meta = queueCityPageMeta(yekaterinburg);
    expect(meta.title).toBe(
      'Очереди на АЗС в Екатеринбурге сейчас — где заправиться без очереди',
    );
    expect(meta.description).toBe(
      'Смотрите, на каких заправках Екатеринбурга сейчас нет очереди, где она небольшая, а какие АЗС лучше объехать. Адреса, цены и время обновления данных.',
    );
    expect(meta.h1).toBe('Очереди на АЗС в Екатеринбурге сейчас');
  });

  it('SEO города из CMS не подменяет заголовок чата: оно относится к городскому хабу', () => {
    const withSeo: City = {
      ...yekaterinburg,
      seo: {
        title: 'Помощь водителям в Екатеринбурге: топливо, техпомощь, цены',
        description: 'Описание городского хаба',
        canonical: null,
        robots: null,
        og_title: null,
        og_description: null,
        og_image: null,
      },
    };
    expect(chatCityPageMeta(withSeo).title).toBe(
      'Чат водителей Екатеринбурга: цены на бензин и очереди на АЗС — Свердловская область',
    );
  });
});
