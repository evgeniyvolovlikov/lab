import { DatePipe } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormField, form, maxLength, required, validate } from '@angular/forms/signals';
import { ActivatedRoute } from '@angular/router';

import { type Observable, catchError, map, of, startWith, switchMap } from 'rxjs';

import {
    type ApplicationStatus,
    COVER_LETTER_LIMIT,
    JobApi,
    type TrackingWrite,
    type Vacancy,
    type JobDetail as VacancyDetail,
    applicationStatuses,
    formatJobSalary,
    safeJobUrl,
} from '@entities/vacancy';

import { ApiError } from '@shared/api';
import { environment, pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib';
import {
    Badge,
    type BreadcrumbItem,
    Breadcrumbs,
    Button,
    FieldFeedback,
    Select,
    Textarea,
} from '@shared/ui';

type State =
    | { readonly kind: 'loading' | 'error' | 'not-found' }
    | { readonly kind: 'ready'; readonly data: VacancyDetail };

@Component({
    selector: 'app-job-detail',
    imports: [Badge, Breadcrumbs, Button, DatePipe, FieldFeedback, FormField, Select, Textarea],
    templateUrl: './job-detail.html',
    styleUrl: './job-detail.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JobDetail {
    private readonly api = inject(JobApi);
    private readonly destroyRef = inject(DestroyRef);
    private readonly route = inject(ActivatedRoute);
    protected readonly i18n = inject(LanguageService);
    protected readonly mock = environment.useMocks;
    private readonly id = toSignal(
        this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
        { requireSync: true },
    );
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ id: this.id(), refresh: this.refresh() }));
    protected readonly state = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ id }) =>
                this.api.detail(id).pipe(
                    map((data): State => ({ kind: 'ready', data })),
                    catchError((error: unknown) =>
                        of<State>({
                            kind:
                                error instanceof ApiError && error.status === 404
                                    ? 'not-found'
                                    : 'error',
                        }),
                    ),
                    startWith<State>({ kind: 'loading' }),
                ),
            ),
        ),
        { initialValue: { kind: 'loading' } as State },
    );

    protected readonly vacancy = computed(() => {
        const state = this.state();
        return state.kind === 'ready' ? state.data.vacancy : null;
    });
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => [
        { label: this.i18n.translate('page.jobs'), link: pageUrl(pageRoutes.jobs) },
        { label: this.vacancy()?.title ?? this.i18n.translate('jobs.details') },
    ]);
    protected readonly sourceUrl = computed(() => safeJobUrl(this.vacancy()?.sourceUrl ?? ''));
    protected readonly salary = computed(
        () =>
            formatJobSalary(this.vacancy()?.salary ?? null, this.i18n.language()) ??
            this.i18n.translate('jobs.salary.unknown'),
    );
    protected readonly statuses = computed(() =>
        applicationStatuses.map((value) => ({
            value,
            label: this.i18n.translate(`jobs.status.${value}`),
        })),
    );
    protected readonly resumes = computed(() => {
        const state = this.state();
        return [
            { value: '', label: this.i18n.translate('jobs.chooseResume'), disabled: true },
            ...(state.kind === 'ready'
                ? state.data.resumes.map((resume) => ({ value: resume.id, label: resume.title }))
                : []),
        ];
    });

    protected readonly pending = signal(false);
    protected readonly failed = signal(false);
    protected readonly applying = signal(false);
    protected readonly submitted = signal(false);
    protected readonly value = signal({ resumeId: '', coverLetter: '' });
    protected readonly fields = form(this.value, (path) => {
        required(path.resumeId);
        required(path.coverLetter, { when: () => this.vacancy()?.coverLetterRequired === true });
        maxLength(path.coverLetter, COVER_LETTER_LIMIT);
        validate(path.coverLetter, ({ value }) =>
            this.vacancy()?.coverLetterRequired && !value().trim() ? { kind: 'blank' } : null,
        );
    });

    protected begin(): void {
        this.value.set({ resumeId: '', coverLetter: '' });
        this.submitted.set(false);
        this.failed.set(false);
        this.applying.set(true);
    }

    protected cancel(): void {
        this.applying.set(false);
        this.failed.set(false);
    }

    protected reload(): void {
        this.failed.set(false);
        this.refresh.update((n) => n + 1);
    }

    protected track(value: TrackingWrite): void {
        this.mutate(this.api.track(this.id(), value));
    }

    protected changeApplication(status: ApplicationStatus): void {
        this.track({ status });
    }

    protected submit(event: Event): void {
        event.preventDefault();
        this.submitted.set(true);
        if (this.fields().invalid()) return;
        this.mutate(this.api.apply(this.id(), { ...this.value(), method: 'api' }));
    }

    protected markExternal(): void {
        if (!window.confirm(this.i18n.translate('jobs.manualConfirm'))) return;
        this.mutate(this.api.apply(this.id(), { resumeId: '', coverLetter: '', method: 'manual' }));
    }

    private mutate(request: Observable<Vacancy>): void {
        if (this.pending()) return;
        this.pending.set(true);
        this.failed.set(false);
        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: () => {
                this.pending.set(false);
                this.applying.set(false);
                this.reload();
            },
            error: () => {
                this.pending.set(false);
                this.failed.set(true);
            },
        });
    }
}
