import { Injectable, inject } from '@angular/core';

import { type Observable, throwError } from 'rxjs';

import { ApiClient } from '@shared/api';

import {
    type ApplicationWrite,
    JOB_PAGE_SIZE,
    type JobDetail,
    type JobPage,
    type JobQuery,
    type TrackingWrite,
    type Vacancy,
    isJobId,
} from '../model/vacancy';

@Injectable({ providedIn: 'root' })
export class JobApi {
    private readonly api = inject(ApiClient);

    list(query: JobQuery): Observable<JobPage> {
        return this.api.request<JobPage>('GET', '/jobs', {
            params: { ...query, pageSize: JOB_PAGE_SIZE },
        });
    }

    detail(id: string): Observable<JobDetail> {
        if (!isJobId(id)) return throwError(() => new Error('Invalid vacancy identifier'));
        return this.api.request<JobDetail>('GET', '/jobs/' + encodeURIComponent(id));
    }

    track(id: string, value: TrackingWrite): Observable<Vacancy> {
        if (!isJobId(id)) return throwError(() => new Error('Invalid vacancy identifier'));
        return this.api.request<Vacancy>('PATCH', '/jobs/' + encodeURIComponent(id) + '/tracking', {
            body: value,
        });
    }

    apply(id: string, value: ApplicationWrite): Observable<Vacancy> {
        if (!isJobId(id)) return throwError(() => new Error('Invalid vacancy identifier'));
        return this.api.request<Vacancy>(
            'POST',
            '/jobs/' + encodeURIComponent(id) + '/applications',
            { body: value },
        );
    }
}
