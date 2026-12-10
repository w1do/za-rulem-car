/**
 * `docs/seo/url-registry-full.csv` → `src/lib/legacy-registry.json`.
 *
 * Реестр старых адресов — источник правды по парам «топливо/сеть × город»:
 * карта сайта берёт оттуда только адреса, которые были на старом сайте, а
 * остальные такие страницы уходят в `noindex` (см. `src/lib/indexability.ts`).
 * Генерация идёт до `astro build` (`prebuild`) и результат коммитится: сборке
 * не нужен разбор CSV и доступ к `docs/` во время старта.
 *
 * Образ собирается из контекста `site/`, где CSV нет. Тогда скрипт не падает,
 * а оставляет закоммиченный JSON и предупреждает в stderr: реестр в образе
 * тот же, что и локально.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SOURCE = fileURLToPath(new URL('../../docs/seo/url-registry-full.csv', import.meta.url));
const TARGET = fileURLToPath(new URL('../src/lib/legacy-registry.json', import.meta.url));

/** Хост в колонке `url`: в пути он не нужен. */
const URL_HOST = /^[a-z][a-z0-9+.-]*:\/\/[^/]*/i;

/** Минимальный разбор CSV: кавычки, запятые и переводы строк внутри значений. */
function parseCsv(text: string): readonly (readonly string[])[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index] ?? '';
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char !== '\r') {
      field += char;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Путь без хоста, query и завершающего слэша (кроме `/`). Шаблонные строки
 * (`/{city}/ceny-na-benzin/{brand}`) пропускаются: в колонке `path` реестра
 * адреса уже развёрнуты по городам, а шаблон — только метка вида страницы.
 */
function toRegistryPath(raw: string): string | null {
  const [pathname] = raw.trim().replace(URL_HOST, '').split(/[?#]/);
  if (pathname === undefined || pathname === '') return null;
  if (pathname.includes('{')) return null;
  const value = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const trimmed = value.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

/**
 * CSV вне контекста образа: берём закоммиченный артефакт как есть. Пустой или
 * битый JSON — это потеря реестра, поэтому сборка падает, а не публикует сайт
 * без старых адресов.
 */
function keepCommittedRegistry(): void {
  if (!existsSync(TARGET)) {
    console.error(
      '[registry] нет ни docs/seo/url-registry-full.csv, ни src/lib/legacy-registry.json: реестр восстанавливать не из чего',
    );
    process.exit(1);
  }

  let committed: unknown;
  try {
    committed = JSON.parse(readFileSync(TARGET, 'utf8'));
  } catch (error) {
    console.error(`[registry] src/lib/legacy-registry.json не разбирается: ${String(error)}`);
    process.exit(1);
  }

  if (!Array.isArray(committed) || committed.length === 0) {
    console.error('[registry] src/lib/legacy-registry.json пуст или это не список адресов');
    process.exit(1);
  }

  console.error(
    `[registry] CSV docs/seo/url-registry-full.csv не найден, реестр берётся из закоммиченного src/lib/legacy-registry.json (${committed.length} адресов)`,
  );
}

if (existsSync(SOURCE)) {
  const rows = parseCsv(readFileSync(SOURCE, 'utf8'));
  const [header = [], ...data] = rows;
  const pathColumn = header.findIndex((column) => column.trim() === 'path');
  if (pathColumn < 0) {
    console.error('[registry] в CSV нет колонки path');
    process.exit(1);
  }

  const paths = new Set<string>();
  let skipped = 0;
  for (const row of data) {
    const path = toRegistryPath(row[pathColumn] ?? '');
    if (path === null) {
      if (row.length > 1) skipped += 1;
      continue;
    }
    paths.add(path);
  }

  const sorted = [...paths].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
  const body = sorted.map((path) => `  ${JSON.stringify(path)}`).join(',\n');
  writeFileSync(TARGET, `[\n${body}\n]\n`, 'utf8');

  console.log(
    `[registry] ${sorted.length} адресов из ${data.length} строк реестра, пропущено ${skipped} → src/lib/legacy-registry.json`,
  );
} else {
  keepCommittedRegistry();
}
