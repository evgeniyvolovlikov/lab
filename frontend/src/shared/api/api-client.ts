import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, InjectionToken, inject } from '@angular/core';

import type { Observable } from 'rxjs';

import { environment } from '../config';
import { API_REQUEST } from './api-context';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
    providedIn: 'root',
    factory: () => environment.apiBaseUrl,
});

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
interface ApiOptions {
    readonly body?: unknown;
    readonly params?:
        | HttpParams
        | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;
}

@Injectable({ providedIn: 'root' })
export class ApiClient {
    private readonly http = inject(HttpClient);
    private readonly baseUrl = inject(API_BASE_URL);

    request<T>(method: ApiMethod, path: string, options: ApiOptions = {}): Observable<T> {
        // Prevent URL normalization from escaping the configured API prefix.
        assertApiPath(path);
        const url = this.baseUrl.replace(/\/$/, '') + path;

        return this.http.request<T>(method, url, {
            body: options.body,
            params: options.params,
            context: new HttpContext().set(API_REQUEST, true),
        });
    }
}

function assertApiPath(path: string): void {
    const invalid = (): never => {
        throw new Error('Expected an API-relative path starting with /');
    };
    if (!path.startsWith('/') || path.startsWith('//') || /[?#\\\s]/u.test(path)) invalid();
    for (const segment of path.slice(1).split('/')) {
        let decoded: string;
        try {
            decoded = decodeURIComponent(segment);
        } catch {
            throw new Error('Expected an API-relative path starting with /');
        }
        if (decoded === '.' || decoded === '..' || /[/\\?#\p{Cc}]/u.test(decoded)) invalid();
    }
}
