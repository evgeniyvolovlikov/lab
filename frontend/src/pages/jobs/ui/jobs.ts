import { DatePipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    linkedSignal,
    signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { map, switchMap } from 'rxjs';

import {
    JobApi,
    type JobQuery,
    type JobView,
    type TrackingWrite,
    type Vacancy,
    defaultJobQuery,
    formatJobSalary,
    jobLevels,
    jobModes,
    jobSorts,
    jobSources,
    jobViews,
    parseJobQuery,
} from '@entities/vacancy';

import { loadState, loadingState } from '@shared/api';
import { environment, pageRoutes, pageUrl } from '@shared/config';
import { LanguageService, type TranslationKey } from '@shared/lib/i18n';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Pagination } from '@shared/ui/pagination';
import { Select, type SelectOption } from '@shared/ui/select';
import { type TabItem, Tabs } from '@shared/ui/tabs';

@Component({
    selector: 'app-jobs',
    imports: [Badge, Button, DatePipe, Pagination, RouterLink, Select, Tabs],
    templateUrl: './jobs.html',
    styleUrl: './jobs.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Jobs {
    private readonly api = inject(JobApi);
    private readonly destroyRef = inject(DestroyRef);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    protected readonly i18n = inject(LanguageService);
    protected readonly mock = environment.useMocks;
    protected readonly query = toSignal(this.route.queryParamMap.pipe(map(parseJobQuery)), {
        requireSync: true,
    });
    protected readonly search = linkedSignal(() => this.query().q);
    protected readonly location = linkedSignal(() => this.query().location);
    protected readonly pending = signal(false);
    protected readonly failed = signal(false);
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ query: this.query(), refresh: this.refresh() }));
    protected readonly state = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ query }) => loadState(() => this.api.list(query))),
        ),
        { initialValue: loadingState },
    );

    protected readonly tabs = computed<readonly TabItem<JobView>[]>(() =>
        jobViews.map((value) => ({ value, label: this.i18n.translate(`jobs.view.${value}`) })),
    );
    protected readonly sources = computed(() => this.options('source', jobSources));
    protected readonly levels = computed(() => this.options('level', jobLevels));
    protected readonly modes = computed(() => this.options('mode', jobModes));
    protected readonly salaries = computed(() => this.options('salary', ['specified'] as const));
    protected readonly sorts = computed(() =>
        jobSorts.map((value) => ({ value, label: this.i18n.translate(`jobs.sort.${value}`) })),
    );

    private options<T extends string>(
        kind: 'source' | 'level' | 'mode' | 'salary',
        values: readonly T[],
    ): readonly SelectOption<T | 'all'>[] {
        return [
            { value: 'all', label: this.i18n.translate('jobs.all') },
            ...values.map((value) => ({
                value,
                label: this.i18n.translate(`jobs.${kind}.${value}` as TranslationKey),
            })),
        ];
    }

    protected salary(job: Vacancy): string {
        return (
            formatJobSalary(job.salary, this.i18n.language()) ??
            this.i18n.translate('jobs.salary.unknown')
        );
    }

    protected detailUrl(id: string): readonly string[] {
        return [pageUrl(pageRoutes.jobs), id];
    }

    protected searchSubmit(event: Event): void {
        event.preventDefault();
        this.update({ q: this.search().trim(), location: this.location().trim() });
    }

    protected update(patch: Partial<JobQuery>): void {
        this.navigate({ ...this.query(), page: 1, ...patch });
    }

    protected reset(): void {
        this.search.set('');
        this.location.set('');
        this.navigate({ ...defaultJobQuery, view: this.query().view });
    }

    private navigate(query: JobQuery): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: Object.fromEntries(
                Object.entries(query).filter(
                    ([key, value]) => value !== defaultJobQuery[key as keyof JobQuery],
                ),
            ),
        });
    }

    protected reload(): void {
        this.failed.set(false);
        this.refresh.update((n) => n + 1);
    }

    protected track(id: string, value: TrackingWrite): void {
        if (this.pending()) return;
        this.pending.set(true);
        this.failed.set(false);
        this.api
            .track(id, value)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    this.reload();
                },
                error: () => {
                    this.pending.set(false);
                    this.failed.set(true);
                },
            });
    }
}
