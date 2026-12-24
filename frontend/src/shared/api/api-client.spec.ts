import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { firstValueFrom } from 'rxjs';

import { API_BASE_URL, ApiClient } from './api-client';
import { ApiError } from './api-error';
import { apiErrorInterceptor } from './api-error.interceptor';

describe('ApiClient', () => {
    let client: ApiClient;
    let http: HttpTestingController;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([apiErrorInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        client = TestBed.inject(ApiClient);
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
        http.verify();
        TestBed.resetTestingModule();
    });

    it('uses the environment base URL and serializes query parameters', async () => {
        const result = firstValueFrom(
            client.request<{ status: string }>('GET', '/health', {
                params: { detail: true },
            }),
        );
        const request = http.expectOne('/api/health?detail=true');
        expect(request.request.method).toBe('GET');
        request.flush({ status: 'ok' });
        await expect(result).resolves.toEqual({ status: 'ok' });
    });

    it('supports request bodies', async () => {
        const result = firstValueFrom(
            client.request('POST', '/example', { body: { name: 'Lab' } }),
        );
        const request = http.expectOne('/api/example');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({ name: 'Lab' });
        request.flush({ id: 1 });
        await expect(result).resolves.toEqual({ id: 1 });
    });

    it('rejects non-relative paths before sending a request', () => {
        for (const path of ['https://example.com', '//example.com', '/\\example.com']) {
            expect(() => client.request('GET', path)).toThrow('Expected an API-relative path');
        }
    });

    it.each([
        [400, 'validation'],
        [401, 'unauthorized'],
        [403, 'forbidden'],
        [404, 'not-found'],
        [422, 'validation'],
        [429, 'http'],
        [503, 'server'],
    ])('normalizes HTTP %s as %s', async (status, kind) => {
        const result = firstValueFrom(client.request('GET', '/health'));
        const rejected = expect(result).rejects.toMatchObject({ name: 'ApiError', status, kind });
        http.expectOne('/api/health').flush({ detail: 'Example' }, { status, statusText: 'Error' });
        await rejected;
    });

    it('normalizes network failures', async () => {
        const result = firstValueFrom(client.request('GET', '/health'));
        const rejected = expect(result).rejects.toMatchObject({
            name: 'ApiError',
            status: 0,
            kind: 'network',
        });
        http.expectOne('/api/health').error(new ProgressEvent('error'));
        await rejected;
    });

    it('leaves requests made outside the API client unchanged', async () => {
        const result = firstValueFrom(TestBed.inject(HttpClient).get('/icons/settings.svg'));
        const rejected = expect(result).rejects.not.toBeInstanceOf(ApiError);
        http.expectOne('/icons/settings.svg').flush(null, { status: 404, statusText: 'Not Found' });
        await rejected;
    });
});

describe('API_BASE_URL override', () => {
    it('accepts a configured base URL with a trailing slash', async () => {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: API_BASE_URL, useValue: '/custom-api/' },
            ],
        });
        const http = TestBed.inject(HttpTestingController);
        const result = firstValueFrom(TestBed.inject(ApiClient).request('GET', '/health'));
        http.expectOne('/custom-api/health').flush({ status: 'ok' });
        await expect(result).resolves.toEqual({ status: 'ok' });
        http.verify();
    });
});

describe('API path boundaries', () => {
    it('rejects path traversal, malformed encodings and embedded query parameters', () => {
        TestBed.configureTestingModule({
            providers: [provideHttpClient(), provideHttpClientTesting()],
        });
        const client = TestBed.inject(ApiClient);
        const http = TestBed.inject(HttpTestingController);
        for (const path of [
            '/../outside',
            '/%2e%2e/outside',
            '/a%2fb',
            '/a%5cb',
            '/a%0Ab',
            '/a?x=1',
            '/a#b',
            '/a%',
        ]) {
            expect(() => client.request('GET', path)).toThrow('Expected an API-relative path');
        }
        http.expectNone(() => true);
    });
});
