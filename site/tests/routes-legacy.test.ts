import { describe, expect, it } from 'vitest';
import { AZS_KINDS, CHAT_FUELS, CMS_PAGE_SLUGS, routes } from '../src/lib/routes';

describe('хелперы адресов легаси-разделов', () => {
  it('строит городские чаты по марке топлива', () => {
    expect(routes.chatVoditeley('moscow')).toBe('/moscow/chat-voditeley');
    expect(routes.chatVoditeleyFuel('moscow', 'ai95')).toBe('/moscow/chat-voditeley/ai95');
    expect(routes.chatCity('moscow')).toBe('/moscow/chat-voditeley');
    expect(routes.chatCityFuel('moscow', 'dt')).toBe('/moscow/chat-voditeley/dt');
  });

  it('строит виды АЗС и очереди города', () => {
    expect(routes.cityAzs('moscow')).toBe('/moscow/azs');
    expect(routes.cityAzsKind('moscow', 'dorogie-zapravki')).toBe('/moscow/azs/dorogie-zapravki');
    expect(routes.azsKind('moscow', 'deshevye-zapravki')).toBe('/moscow/azs/deshevye-zapravki');
    expect(routes.cityQueues('moscow')).toBe('/moscow/ochered-na-azs');
    expect(routes.queueCity('moscow')).toBe('/moscow/queue');
    expect(routes.calculatorCity('moscow')).toBe('/moscow/calculator');
  });

  it('городской вариант ведёт canonical на хаб', () => {
    expect(routes.cityAlias('moscow', 'queue')).toEqual({ path: '/moscow/queue', canonical: '/queue' });
    expect(routes.cityAlias('moscow', 'calculator')).toEqual({ path: '/moscow/calculator', canonical: '/calculator' });
  });

  it('строит адреса информационных страниц CMS', () => {
    expect(routes.cmsPage('about')).toBe('/about');
    expect(CMS_PAGE_SLUGS).toContain('pochemu-neobhodima-predoplata');
  });

  it('словари топлива чата и видов АЗС совпадают с реестром адресов', () => {
    expect(CHAT_FUELS.map((fuel) => fuel.slug)).toEqual(['ai92', 'ai95', 'ai100', 'dt']);
    expect(AZS_KINDS.map((kind) => kind.slug)).toEqual(['deshevye-zapravki', 'dorogie-zapravki']);
  });
});
