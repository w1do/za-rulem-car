/**
 * Падежи названий городов для текстов, которые переносятся с живого сайта 1:1
 * («в Архангельске», «заправок Архангельска»). В CMS у города хранится только
 * именительный падеж, поэтому формы собираются здесь: сначала словарь
 * нестандартных названий, затем правила по окончанию.
 *
 * Если название не удалось просклонять уверенно (`null`), текст страницы
 * использует оборот «в городе …» / «города …» — так же, как `page-seo.ts`
 * обходится без падежей в остальных шаблонах.
 */

export interface CityCaseForms {
  /** «в Архангельске» — предложный падеж. */
  readonly prepositional: string;
  /** «заправок Архангельска» — родительный падеж. */
  readonly genitive: string;
}

/** Составные, Pluralia tantum и прочие названия, где правила не годятся. */
const CITY_CASES: Readonly<Record<string, CityCaseForms>> = {
  'санкт-петербург': { prepositional: 'Санкт-Петербурге', genitive: 'Санкт-Петербурга' },
  'нижний новгород': { prepositional: 'Нижнем Новгороде', genitive: 'Нижнего Новгорода' },
  'великий новгород': { prepositional: 'Великом Новгороде', genitive: 'Великого Новгорода' },
  'нижний тагил': { prepositional: 'Нижнем Тагиле', genitive: 'Нижнего Тагила' },
  'ростов-на-дону': { prepositional: 'Ростове-на-Дону', genitive: 'Ростова-на-Дону' },
  'каменск-уральский': {
    prepositional: 'Каменске-Уральском',
    genitive: 'Каменска-Уральского',
  },
  'комсомольск-на-амуре': {
    prepositional: 'Комсомольске-на-Амуре',
    genitive: 'Комсомольска-на-Амуре',
  },
  'набережные челны': { prepositional: 'Набережных Челнах', genitive: 'Набережных Челнов' },
  'старый оскол': { prepositional: 'Старом Осколе', genitive: 'Старого Оскола' },
  'новый уренгой': { prepositional: 'Новом Уренгое', genitive: 'Нового Уренгоя' },
  'великие луки': { prepositional: 'Великих Луках', genitive: 'Великих Лук' },
  'йошкар-ола': { prepositional: 'Йошкар-Оле', genitive: 'Йошкар-Олы' },
  'гусь-хрустальный': { prepositional: 'Гусе-Хрустальном', genitive: 'Гуся-Хрустального' },
  'улан-удэ': { prepositional: 'Улан-Удэ', genitive: 'Улан-Удэ' },
  химки: { prepositional: 'Химках', genitive: 'Химок' },
  мытищи: { prepositional: 'Мытищах', genitive: 'Мытищ' },
  люберцы: { prepositional: 'Люберцах', genitive: 'Люберец' },
  сочи: { prepositional: 'Сочи', genitive: 'Сочи' },
  // Крым: правило даёт «в Феодосие» / «в Евпаторие», а живой сайт пишет «в Феодосии».
  феодосия: { prepositional: 'Феодосии', genitive: 'Феодосии' },
  евпатория: { prepositional: 'Евпатории', genitive: 'Евпатории' },
};

const HUSHING = 'гкхжчшщц';

/**
 * Формы названия города в предложном и родительном падежах.
 * `null` — название не просклонялось правилом без риска ошибиться.
 */
export function cityCaseForms(name: string): CityCaseForms | null {
  const trimmed = name.trim();
  if (trimmed === '') return null;

  const known = CITY_CASES[trimmed.toLowerCase()];
  if (known !== undefined) return known;

  // Дефис и пробел в незнакомом названии — почти всегда составное имя
  // («Славянск-на-Кубани», «Старая Русса»), правило даст мусор.
  if (trimmed.includes('-') || trimmed.includes(' ')) return null;

  const lower = trimmed.toLowerCase();
  const last = lower.at(-1) ?? '';
  const stem = trimmed.slice(0, -1);

  if (last === 'а') {
    const hushing = HUSHING.includes(lower.at(-2) ?? '');
    return {
      prepositional: `${stem}е`,
      genitive: `${stem}${hushing ? 'и' : 'ы'}`,
    };
  }

  if (last === 'я') {
    return { prepositional: `${stem}е`, genitive: `${stem}и` };
  }

  if (last === 'ь') {
    if (lower.endsWith('ль')) return { prepositional: `${stem}е`, genitive: `${stem}я` };
    return { prepositional: `${stem}и`, genitive: `${stem}и` };
  }

  if ('оеёиуыэю'.includes(last)) return { prepositional: trimmed, genitive: trimmed };

  // «-й» (Уренгой, Александов Гай) и гласные вне списка — без правила.
  if (last === 'й' || !/[а-яё]/.test(last)) return null;

  return { prepositional: `${trimmed}е`, genitive: `${trimmed}а` };
}

/** «в Архангельске» либо «в городе Архангельск», если падеж неизвестен. */
export function inCity(name: string): string {
  const forms = cityCaseForms(name);
  return forms === null ? `в городе ${name}` : `в ${forms.prepositional}`;
}

/** «Архангельска» либо «города Архангельск», если падеж неизвестен. */
export function ofCity(name: string): string {
  const forms = cityCaseForms(name);
  return forms === null ? `города ${name}` : forms.genitive;
}
