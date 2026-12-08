import { TtlCache } from './cache';
import { CmsError, CmsNotFoundError } from './errors';
import type {
  Category,
  City,
  CursorMeta,
  Entry,
  Envelope,
  Page,
  PaginationMeta,
  Post,
  ResolvedPath,
} from './types';

export interface CmsClientOptions {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly timeoutMs?: number;
  readonly cacheTtlMs?: number;
  readonly retries?: number;
  readonly fetchImpl?: typeof fetch;
  readonly now?: () => number;
  readonly onError?: (error: CmsError) => void;
}

export interface EntriesQuery {
  readonly page?: number;
  readonly perPage?: number;
  readonly sort?: string;
  readonly direction?: 'asc' | 'desc';
}

export interface PostsQuery {
  readonly locale?: string;
  readonly category?: number;
  readonly tag?: string;
  readonly cursor?: string;
}

export interface CmsClient {
  readonly baseUrl: string;
  entries<TValues>(collection: string, query?: EntriesQuery): Promise<Envelope<readonly Entry<TValues>[], PaginationMeta>>;
  allEntries<TValues>(collection: string): Promise<readonly Entry<TValues>[]>;
  entry<TValues>(collection: string, slug: string): Promise<Entry<TValues>>;
  posts(query?: PostsQuery): Promise<Envelope<readonly Post[], CursorMeta>>;
  post(slug: string): Promise<Post>;
  page(slug: string): Promise<Page>;
  cities(): Promise<readonly City[]>;
  categories(): Promise<readonly Category[]>;
  resolve(path: string): Promise<ResolvedPath | null>;
}

const MAX_PER_PAGE = 48;
/** `per_page` справочника городов: CMS принимает до 100 записей на страницу. */
const CITIES_PER_PAGE = 100;
const RETRY_DELAY_MS = 150;

type Query = Readonly<Record<string, string | number | undefined>>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildUrl(baseUrl: string, path: string, query?: Query): string {
  const url = new URL(`${baseUrl.replace(/\/+$/, '')}${path}`);
  if (query !== undefined) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function createCmsClient(options: CmsClientOptions): CmsClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs ?? 8000;
  const retries = options.retries ?? 1;
  const fetchImpl = options.fetchImpl ?? fetch;
  const cache = new TtlCache({ ttlMs: options.cacheTtlMs ?? 0, ...(options.now === undefined ? {} : { now: options.now }) });
  const cacheEnabled = (options.cacheTtlMs ?? 0) > 0;

  async function fetchOnce(url: string): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, timeoutMs);
    try {
      return await fetchImpl(url, {
        method: 'GET',
        headers: { 'X-Api-Key': options.apiKey, Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch (error) {
      const isAbort = error instanceof Error && error.name === 'AbortError';
      throw new CmsError(isAbort ? `CMS не ответила за ${timeoutMs} мс` : 'CMS недоступна', {
        status: 0,
        code: isAbort ? 'timeout' : 'network',
        cause: error,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  function assertEnvelope<TEnvelope>(payload: unknown, url: string): TEnvelope {
    if (!isRecord(payload) || !('data' in payload)) {
      throw new CmsError(`Неожиданный ответ CMS: ${url}`, {
        status: 0,
        code: 'invalid_response',
        details: payload,
      });
    }
    return payload as unknown as TEnvelope;
  }

  function errorFromResponse(status: number, payload: unknown, url: string): CmsError {
    const envelope = isRecord(payload) && isRecord(payload['error']) ? payload['error'] : null;
    const code = envelope !== null && typeof envelope['code'] === 'string' ? envelope['code'] : `http_${status}`;
    const message =
      envelope !== null && typeof envelope['message'] === 'string'
        ? envelope['message']
        : `CMS ответила ${status}: ${url}`;
    const traceId = envelope !== null && typeof envelope['trace_id'] === 'string' ? envelope['trace_id'] : null;
    const details = envelope !== null ? (envelope['details'] ?? null) : null;
    if (status === 404) return new CmsNotFoundError(message, { code, details, traceId });
    return new CmsError(message, { status, code, details, traceId });
  }

  async function requestEnvelope<TEnvelope>(path: string, query?: Query): Promise<TEnvelope> {
    const url = buildUrl(baseUrl, path, query);
    if (cacheEnabled) {
      const cached = cache.get<TEnvelope>(url);
      if (cached !== undefined) return cached;
    }

    let lastError: CmsError | null = null;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      const response = await fetchOnce(url);
      const text = await response.text();
      const payload: unknown = text === '' ? null : safeJson(text);

      if (response.ok) {
        const envelope = assertEnvelope<TEnvelope>(payload, url);
        if (cacheEnabled) cache.set(url, envelope);
        return envelope;
      }

      lastError = errorFromResponse(response.status, payload, url);
      const retryable = response.status >= 500;
      if (!retryable || attempt === retries) break;
      await sleep(RETRY_DELAY_MS);
    }

    const error = lastError ?? new CmsError(`CMS ответила ошибкой: ${url}`, { status: 0, code: 'invalid_response' });
    options.onError?.(error);
    throw error;
  }

  async function request<TData>(path: string, query?: Query): Promise<TData> {
    const envelope = await requestEnvelope<{ readonly data: TData }>(path, query);
    return envelope.data;
  }

  async function entries<TValues>(
    collection: string,
    query?: EntriesQuery,
  ): Promise<Envelope<readonly Entry<TValues>[], PaginationMeta>> {
    const envelope = await requestEnvelope<Envelope<readonly Entry<TValues>[], PaginationMeta>>(
      `/api/v1/content/collections/${encodeURIComponent(collection)}/entries`,
      {
        page: query?.page,
        per_page: query?.perPage,
        sort: query?.sort,
        direction: query?.direction,
      },
    );
    return { data: envelope.data ?? [], ...(envelope.meta === undefined ? {} : { meta: envelope.meta }) };
  }

  async function allEntries<TValues>(collection: string): Promise<readonly Entry<TValues>[]> {
    const collected: Entry<TValues>[] = [];
    let page = 1;
    let lastPage: number;
    do {
      const response = await entries<TValues>(collection, { page, perPage: MAX_PER_PAGE });
      collected.push(...response.data);
      lastPage = response.meta?.last_page ?? 1;
      page += 1;
    } while (page <= lastPage);
    return collected;
  }

  return {
    baseUrl,
    entries,
    allEntries,
    async entry<TValues>(collection: string, slug: string): Promise<Entry<TValues>> {
      return request<Entry<TValues>>(
        `/api/v1/content/collections/${encodeURIComponent(collection)}/entries/${encodeURIComponent(slug)}`,
      );
    },
    async posts(query?: PostsQuery): Promise<Envelope<readonly Post[], CursorMeta>> {
      const envelope = await requestEnvelope<Envelope<readonly Post[], CursorMeta>>('/api/v1/content/posts', {
        locale: query?.locale,
        category: query?.category,
        tag: query?.tag,
        cursor: query?.cursor,
      });
      return { data: envelope.data ?? [], ...(envelope.meta === undefined ? {} : { meta: envelope.meta }) };
    },
    async post(slug: string): Promise<Post> {
      return request<Post>(`/api/v1/content/posts/${encodeURIComponent(slug)}`);
    },
    async page(slug: string): Promise<Page> {
      return request<Page>(`/api/v1/content/pages/${encodeURIComponent(slug)}`);
    },
    async cities(): Promise<readonly City[]> {
      // Просим максимальную страницу (100) и идём по `meta.last_page`: когда CMS
      // отдаёт справочник (~294 города) частями, без обхода сайт увидел бы только
      // первую порцию. Каждая страница кешируется клиентом по своему URL.
      const collected: City[] = [];
      let page = 1;
      let lastPage: number;
      do {
        const envelope = await requestEnvelope<Envelope<readonly City[], PaginationMeta>>(
          '/api/v1/content/cities',
          { page, per_page: CITIES_PER_PAGE },
        );
        collected.push(...(envelope.data ?? []));
        lastPage = envelope.meta?.last_page ?? 1;
        page += 1;
      } while (page <= lastPage);
      return collected;
    },
    async categories(): Promise<readonly Category[]> {
      return request<readonly Category[]>('/api/v1/content/categories');
    },
    async resolve(path: string): Promise<ResolvedPath | null> {
      try {
        const resolved = await request<ResolvedPath>('/api/v1/content/resolve', { path });
        return resolved;
      } catch (error) {
        if (error instanceof CmsNotFoundError) return null;
        throw error;
      }
    },
  };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { raw: text } as Record<string, unknown>;
  }
}
