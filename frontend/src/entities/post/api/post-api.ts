import { Injectable, inject } from '@angular/core';

import type { Observable } from 'rxjs';

import { ApiClient } from '@shared/api';

import { POST_PAGE_SIZE, type PostFilters, type PostPage, type PostQuery } from '../model/post';

@Injectable({ providedIn: 'root' })
export class PostApi {
    private readonly api = inject(ApiClient);

    list(query: PostQuery): Observable<PostPage> {
        return this.api.request<PostPage>('GET', '/posts', {
            params: { ...query, pageSize: POST_PAGE_SIZE },
        });
    }

    filters(): Observable<PostFilters> {
        return this.api.request<PostFilters>('GET', '/posts/filters');
    }
}
