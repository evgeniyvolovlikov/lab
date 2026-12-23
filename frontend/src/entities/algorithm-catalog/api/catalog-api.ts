import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    type AlgorithmCatalog,
    type Category,
    type CategoryWrite,
    isCatalogId,
} from '../model/catalog';

@Injectable({ providedIn: 'root' })
export class CatalogApi {
    private readonly api = inject(ApiClient);

    list(): Observable<AlgorithmCatalog> {
        return this.api.request<AlgorithmCatalog>('GET', '/algorithms/catalog');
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
