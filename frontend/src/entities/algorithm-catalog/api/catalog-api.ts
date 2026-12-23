import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    type AlgorithmCatalog,
    type Category,
    type CategoryWrite,
    type Topic,
    type TopicWrite,
    isCatalogId,
} from '../model/catalog';

@Injectable({ providedIn: 'root' })
export class CatalogApi {
    private readonly api = inject(ApiClient);

    list(): Observable<AlgorithmCatalog> {
        return this.api.request<AlgorithmCatalog>('GET', '/algorithms/catalog');
    }

    topic(id: string): Observable<Topic> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid topic identifier'));
        return this.api.request<Topic>('GET', '/algorithms/topics/' + encodeURIComponent(id));
    }

    createTopic(value: TopicWrite): Observable<Topic> {
        return this.api.request<Topic>('POST', '/algorithms/topics', { body: value });
    }

    updateTopic(id: string, value: TopicWrite): Observable<Topic> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid topic identifier'));
        return this.api.request<Topic>('PATCH', '/algorithms/topics/' + encodeURIComponent(id), {
            body: value,
        });
    }

    changeTopicStatus(id: string, status: 'archived' | 'draft'): Observable<Topic> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid topic identifier'));
        return this.api.request<Topic>(
            'PATCH',
            '/algorithms/topics/' + encodeURIComponent(id) + '/status',
            { body: { status } },
        );
    }

    deleteTopic(id: string): Observable<void> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid topic identifier'));
        return this.api.request<void>('DELETE', '/algorithms/topics/' + encodeURIComponent(id));
    }

    createCategory(value: CategoryWrite): Observable<Category> {
        return this.api.request<Category>('POST', '/algorithms/categories', { body: value });
    }

    updateCategory(id: string, value: CategoryWrite): Observable<Category> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid category identifier'));
        return this.api.request<Category>(
            'PATCH',
            '/algorithms/categories/' + encodeURIComponent(id),
            { body: value },
        );
    }

    deleteCategory(id: string): Observable<void> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid category identifier'));
        return this.api.request<void>('DELETE', '/algorithms/categories/' + encodeURIComponent(id));
    }
}
