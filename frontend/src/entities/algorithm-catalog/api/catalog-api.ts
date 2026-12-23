import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    type AlgorithmCatalog,
    type Category,
    type CategoryWrite,
    type Problem,
    type ProblemDetail,
    type ProblemWrite,
    type Solution,
    type SolutionWrite,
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

    problem(id: string): Observable<ProblemDetail> {
        return this.problemRequest<ProblemDetail>('GET', id);
    }
    createProblem(value: ProblemWrite): Observable<Problem> {
        return this.api.request<Problem>('POST', '/algorithms/problems', { body: value });
    }
    updateProblem(id: string, value: ProblemWrite): Observable<Problem> {
        return this.problemRequest<Problem>('PATCH', id, value);
    }
    deleteProblem(id: string): Observable<void> {
        return this.problemRequest<void>('DELETE', id);
    }
    createSolution(id: string, value: SolutionWrite): Observable<Solution> {
        return this.solutionRequest<Solution>('POST', id, undefined, value);
    }
    updateSolution(id: string, solutionId: string, value: SolutionWrite): Observable<Solution> {
        return this.solutionRequest<Solution>('PATCH', id, solutionId, value);
    }
    deleteSolution(id: string, solutionId: string): Observable<void> {
        return this.solutionRequest<void>('DELETE', id, solutionId);
    }
    private problemRequest<T>(
        method: 'GET' | 'PATCH' | 'DELETE',
        id: string,
        body?: ProblemWrite,
    ): Observable<T> {
        if (!isCatalogId(id)) return throwError(() => new Error('Invalid problem identifier'));
        return this.api.request<T>(method, '/algorithms/problems/' + encodeURIComponent(id), {
            body,
        });
    }
    private solutionRequest<T>(
        method: 'POST' | 'PATCH' | 'DELETE',
        id: string,
        solutionId?: string,
        body?: SolutionWrite,
    ): Observable<T> {
        if (!isCatalogId(id) || (solutionId !== undefined && !isCatalogId(solutionId)))
            return throwError(() => new Error('Invalid solution identifier'));
        const path =
            '/algorithms/problems/' +
            encodeURIComponent(id) +
            '/solutions' +
            (solutionId ? '/' + encodeURIComponent(solutionId) : '');
        return this.api.request<T>(method, path, { body });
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
