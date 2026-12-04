import { APIRequestContext, APIResponse } from '@playwright/test';
import { logger } from '../utils/logger';
import { step } from '../utils/step';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
export interface RequestOptions {
  data?: unknown;
  params?: Record<string, string | number | boolean>;
  token?: string;
}

const MAX_BODY_LOG = 1500;

/** Thin wrapper over Playwright's request context that logs every call and wraps it in a step. */
export class ApiClient {
  constructor(private readonly request: APIRequestContext) {}

  get(path: string, opts: RequestOptions = {}) { return this.send('GET', path, opts); }
  post(path: string, opts: RequestOptions = {}) { return this.send('POST', path, opts); }
  put(path: string, opts: RequestOptions = {}) { return this.send('PUT', path, opts); }
  patch(path: string, opts: RequestOptions = {}) { return this.send('PATCH', path, opts); }
  delete(path: string, opts: RequestOptions = {}) { return this.send('DELETE', path, opts); }

  async send(method: Method, path: string, { data, params, token }: RequestOptions): Promise<APIResponse> {
    return step(`${method} ${path}`, async () => {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (data !== undefined) logger.debug(`--> ${method} ${path} body=${truncate(JSON.stringify(data))}`);
      const started = Date.now();
      const response = await this.request.fetch(path, { method, data, params, headers });
      const body = await response.text().catch(() => '');
      logger.info(`<-- ${method} ${path}${params ? ` ${JSON.stringify(params)}` : ''} ${response.status()} (${Date.now() - started} ms)`);
      logger.debug(`<-- body=${truncate(body)}`);
      return response;
    });
  }
}

function truncate(text: string): string {
  return text.length > MAX_BODY_LOG ? `${text.slice(0, MAX_BODY_LOG)}... (${text.length} chars)` : text;
}
