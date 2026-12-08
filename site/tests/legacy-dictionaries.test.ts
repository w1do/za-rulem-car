import { describe, expect, it } from 'vitest';
import {
  AZS_KIND_ENTRIES,
  CHAT_FUEL_ENTRIES,
  CHAT_TOPICS,
  DRIVER_FUEL_SLUGS,
  ROUTE_AZS_KIND_SLUGS,
  ROUTE_CHAT_FUEL_SLUGS,
  azsEmptyState,
  findAzsKind,
  findChatFuel,
  findChatTopic,
  isChatTopic,
  isDriverFuelSlug,
  oppositeAzsKind,
  otherChatFuels,
} from '../src/lib/legacy/dictionaries';
import { cityCaseForms, inCity, ofCity } from '../src/lib/legacy/city-cases';
import { routes } from '../src/lib/routes';

describe('словари динамических разделов', () => {
  it('марки топлива чата совпадают с реестром адресов', () => {
    expect(CHAT_FUEL_ENTRIES.map((fuel) => fuel.slug)).toEqual([...ROUTE_CHAT_FUEL_SLUGS]);
    expect(ROUTE_CHAT_FUEL_SLUGS).toEqual(['ai92', 'ai95', 'ai100', 'dt']);
  });

  it('виды АЗС совпадают с реестром адресов', () => {
    expect(AZS_KIND_ENTRIES.map((kind) => kind.slug)).toEqual([...ROUTE_AZS_KIND_SLUGS]);
    expect(ROUTE_AZS_KIND_SLUGS).toEqual(['deshevye-zapravki', 'dorogie-zapravki']);
  });

  it('неизвестный слаг марки или вида даёт null — страница отвечает 404', () => {
    expect(findChatFuel('ai98')).toBeNull();
    expect(findChatFuel('binzin')).toBeNull();
    expect(findAzsKind('srednie-zapravki')).toBeNull();
    expect(findAzsKind('')).toBeNull();
  });

  it('известные слаги возвращают подписи живого сайта', () => {
    expect(findChatFuel('dt')?.label).toBe('ДТ');
    expect(findChatFuel('ai95')?.topic).toBe('ai95');
    expect(findChatFuel('ai100')?.cardTitle).toBe('Бензин АИ-100');
    expect(findAzsKind('dorogie-zapravki')?.label).toBe('Дорогие заправки');
    expect(oppositeAzsKind('dorogie-zapravki').slug).toBe('deshevye-zapravki');
  });

  it('другие марки не содержат текущую', () => {
    expect(otherChatFuels('ai95').map((fuel) => fuel.slug)).toEqual(['ai92', 'ai100', 'dt']);
  });

  it('каналы чата: общий, три марки, дизель и очереди', () => {
    expect(CHAT_TOPICS.map((topic) => topic.id)).toEqual([
      'general',
      'ai95',
      'ai92',
      'ai100',
      'dt',
      'queue',
    ]);
    expect(isChatTopic('queue')).toBe(true);
    expect(isChatTopic('ai98')).toBe(false);
    expect(findChatTopic('general')?.title).toBe('Общий чат');
  });

  it('профили водителей принимают только сегмент binzin', () => {
    expect(isDriverFuelSlug('binzin')).toBe(true);
    expect(isDriverFuelSlug('ai95')).toBe(false);
    expect(DRIVER_FUEL_SLUGS).toHaveLength(1);
  });

  it('пустое состояние цен не придумывает цифры', () => {
    expect(azsEmptyState('АИ-92')).toEqual({
      title: 'Свежих цен АИ-92 пока недостаточно',
      note: 'Секция появится после получения актуальных адресных данных минимум от одной открытой АЗС.',
    });
  });
});

describe('падежи городов в текстах страниц', () => {
  it('города CMS склоняются как на живом сайте', () => {
    expect(cityCaseForms('Москва')).toEqual({ prepositional: 'Москве', genitive: 'Москвы' });
    expect(cityCaseForms('Санкт-Петербург')).toEqual({
      prepositional: 'Санкт-Петербурге',
      genitive: 'Санкт-Петербурга',
    });
    expect(cityCaseForms('Нижний Новгород')).toEqual({
      prepositional: 'Нижнем Новгороде',
      genitive: 'Нижнего Новгорода',
    });
    expect(cityCaseForms('Екатеринбург')).toEqual({
      prepositional: 'Екатеринбурге',
      genitive: 'Екатеринбурга',
    });
    expect(cityCaseForms('Казань')).toEqual({ prepositional: 'Казани', genitive: 'Казани' });
    expect(cityCaseForms('Уфа')).toEqual({ prepositional: 'Уфе', genitive: 'Уфы' });
    expect(cityCaseForms('Самара')).toEqual({ prepositional: 'Самаре', genitive: 'Самары' });
  });

  it('сложные названия берутся из словаря', () => {
    expect(inCity('Ростов-на-Дону')).toBe('в Ростове-на-Дону');
    expect(ofCity('Каменск-Уральский')).toBe('Каменска-Уральского');
    expect(inCity('Химки')).toBe('в Химках');
    expect(inCity('Сочи')).toBe('в Сочи');
    expect(inCity('Тюмень')).toBe('в Тюмени');
    expect(ofCity('Анапа')).toBe('Анапы');
  });

  it('неизвестное составное название не склоняется наугад', () => {
    expect(cityCaseForms('Старая Русса')).toBeNull();
    expect(inCity('Старая Русса')).toBe('в городе Старая Русса');
    expect(ofCity('Старая Русса')).toBe('города Старая Русса');
  });

  it('адреса города остаются каноническими', () => {
    expect(routes.chatCity('nizhny-novgorod')).toBe('/nizhny-novgorod/chat-voditeley');
    expect(routes.chatCityFuel('nizhny-novgorod', 'ai95')).toBe(
      '/nizhny-novgorod/chat-voditeley/ai95',
    );
    expect(routes.azsKind('nizhny-novgorod', 'deshevye-zapravki')).toBe(
      '/nizhny-novgorod/azs/deshevye-zapravki',
    );
    expect(routes.cityQueues('nizhny-novgorod')).toBe('/nizhny-novgorod/ochered-na-azs');
    expect(routes.queueCity('nizhny-novgorod')).toBe('/nizhny-novgorod/queue');
  });
});
