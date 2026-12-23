import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    POST_PAGE_SIZE,
    type PostDetail,
    type PostFilters,
    type PostPage,
    type PostQuery,
} from '../model/post';

@Injectable({ providedIn: 'root' })
export class PostApi {
    private readonly api = inject(ApiClient);

    list(query: PostQuery): Observable<PostPage> {
        return this.api.request<PostPage>('GET', '/posts', {
            params: { ...query, pageSize: POST_PAGE_SIZE },
        });
    }

    detail(id: string): Observable<PostDetail> {
        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id) || id === 'filters' || id === 'new') {
            return throwError(() => new Error('Invalid material identifier'));
        }
        return this.api.request<PostDetail>('GET', '/posts/' + encodeURIComponent(id));
    }

    filters(): Observable<PostFilters> {
        return this.api.request<PostFilters>('GET', '/posts/filters');
    }
}
