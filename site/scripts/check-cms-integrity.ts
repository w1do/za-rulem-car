import { fileURLToPath } from 'node:url';
import { createCmsClient } from '../src/lib/cms/client';
import { COLLECTIONS } from '../src/lib/cms/collections';
import type {
  CaseEntry,
  FaqEntry,
  FuelCardEntry,
  HomeSectionEntry,
  PartnerEntry,
  ReviewEntry,
  RoadEntry,
  ServiceCityEntry,
  ServiceEntry,
} from '../src/lib/cms/collections';
import type { City, Page, Post } from '../src/lib/cms/types';
import {
  collectBarePaths,
  collectBrokenLinks,
  collectTrassyRoadCollisions,
  formatBarePaths,
  formatBrokenLinks,
} from '../src/lib/integrity';
import type { IntegrityData } from '../src/lib/integrity';
import { isCmsError } from '../src/lib/cms/errors';
import { citySlugIndex } from '../src/lib/cities';
import { mergeStaticCities } from '../src/lib/cities-static';
import { CMS_PAGE_SLUGS } from '../src/lib/routes';

// Локальный запуск: переменные можно держать в site/.env, в CI они приходят из окружения.
try {
  process.loadEnvFile(fileURLToPath(new URL('../.env', import.meta.url)));
} catch {
  // Файла нет — работаем с тем, что уже в окружении.
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    console.error(`Не задана переменная окружения ${name} (CMS_BASE_URL и CMS_API_KEY)`);
    process.exit(1);
  }
  return value.trim();
}

function fail(error: unknown): never {
  if (isCmsError(error)) {
    const status = error.status > 0 ? `HTTP ${error.status} (${error.code})` : error.code;
    console.error(`check:cms: ${error.message} [${status}]`);
  } else {
    console.error(`check:cms: ${error instanceof Error ? error.message : String(error)}`);
  }
  process.exit(1);
}

const client = createCmsClient({
  baseUrl: requireEnv('CMS_BASE_URL'),
  apiKey: requireEnv('CMS_API_KEY'),
  cacheTtlMs: 0,
});

try {
  const [services, serviceCity, fuelCards, roads, partners, faq, cases, reviews, homeSections, cities, posts] = await Promise.all([
    client.allEntries<ServiceEntry['values']>(COLLECTIONS.services),
    client.allEntries<ServiceCityEntry['values']>(COLLECTIONS.serviceCity),
    client.allEntries<FuelCardEntry['values']>(COLLECTIONS.fuelCards),
    client.allEntries<RoadEntry['values']>(COLLECTIONS.roads),
    client.allEntries<PartnerEntry['values']>(COLLECTIONS.partners),
    client.allEntries<FaqEntry['values']>(COLLECTIONS.faq),
    client.allEntries<CaseEntry['values']>(COLLECTIONS.cases),
    client.allEntries<ReviewEntry['values']>(COLLECTIONS.reviews),
    client.allEntries<HomeSectionEntry['values']>(COLLECTIONS.homeSections),
    client.cities(),
    client.posts(),
  ]);

  // Информационные страницы: списка публичный API не отдаёт, читаем известные слаги.
  const pages = (
    await Promise.all(CMS_PAGE_SLUGS.map((slug) => client.page(slug).catch(() => null)))
  ).filter((page): page is Page => page !== null);
  const categories = await client.categories();

  const data: IntegrityData = {
    services,
    serviceCity,
    fuelCards,
    roads,
    partners,
    faq,
    cases,
    reviews,
    homeSections,
    cities: mergeStaticCities(cities as readonly City[]),
    posts: posts.data as readonly Post[],
    pages,
  };

  // Обратный резолв города должен быть однозначным: два CMS-slug-а на один
  // публичный адрес (`saint_petersburg` и `saint-petersburg`) — расхождение CMS.
  citySlugIndex((cities as readonly City[]).map((city) => city.slug));

  const broken = collectBrokenLinks(data);
  const bare = collectBarePaths(data);
  const collisions = collectTrassyRoadCollisions(data.posts, roads, categories);
  const summary = [
    `services ${services.length}`,
    `service-city ${serviceCity.length}`,
    `fuel-cards ${fuelCards.length}`,
    `roads ${roads.length}`,
    `partners ${partners.length}`,
    `faq ${faq.length}`,
    `cases ${cases.length}`,
    `reviews ${reviews.length}`,
    `home-sections ${homeSections.length}`,
    `cities ${data.cities.length}`,
    `pages ${pages.length}`,
    `posts ${posts.data.length}`,
  ].join(', ');

  if (broken.length > 0) {
    console.error(`Битых text-slug связей: ${broken.length}`);
    console.error(formatBrokenLinks(broken));
  }

  if (collisions.length > 0) {
    console.error(`Коллизий слагов постов и трасс: ${collisions.length}`);
    console.error(formatBrokenLinks(collisions));
  }

  if (bare.length > 0) {
    console.error(`Голых внутренних путей в текстах: ${bare.length}`);
    console.error(formatBarePaths(bare));
  }

  if (broken.length > 0 || collisions.length > 0 || bare.length > 0) process.exit(1);

  console.log(`Связи коллекций целы: ${summary}`);
} catch (error) {
  fail(error);
}
