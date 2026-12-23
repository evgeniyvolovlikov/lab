import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    POST_PAGE_SIZE,
    type PostCategory,
    type PostDetail,
    type PostFilters,
    type PostPage,
    type PostQuery,
} from '../model/post';
import { type PostWrite, isPostId } from '../model/post-write';

@Injectable({ providedIn: 'root' })
export class PostApi {
    private readonly api = inject(ApiClient);

    list(query: PostQuery): Observable<PostPage> {
        return this.api.request<PostPage>('GET', '/posts', {
            params: { ...query, pageSize: POST_PAGE_SIZE },
        });
    }

    detail(id: string): Observable<PostDetail> {
        if (!isPostId(id)) {
            return throwError(() => new Error('Invalid material identifier'));
        }
        return this.api.request<PostDetail>('GET', '/posts/' + encodeURIComponent(id));
    }

    create(value: PostWrite): Observable<PostDetail> {
        return this.api.request<PostDetail>('POST', '/posts', { body: value });
    }

    update(id: string, value: PostWrite): Observable<PostDetail> {
        if (!isPostId(id)) return throwError(() => new Error('Invalid material identifier'));
        return this.api.request<PostDetail>('PATCH', '/posts/' + encodeURIComponent(id), {
            body: value,
        });
    }

    changeStatus(id: string, status: 'archived' | 'draft'): Observable<PostDetail> {
        if (!isPostId(id)) return throwError(() => new Error('Invalid material identifier'));
        return this.api.request<PostDetail>(
            'PATCH',
            '/posts/' + encodeURIComponent(id) + '/status',
            {
                body: { status },
            },
        );
    }

    delete(id: string): Observable<void> {
        if (!isPostId(id)) return throwError(() => new Error('Invalid material identifier'));
        return this.api.request<void>('DELETE', '/posts/' + encodeURIComponent(id));
    }

    createCategory(title: string): Observable<PostCategory> {
        return this.api.request<PostCategory>('POST', '/posts/categories', { body: { title } });
    }

    filters(): Observable<PostFilters> {
        return this.api.request<PostFilters>('GET', '/posts/filters');
    }
}
