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
import { FormField, form, maxLength, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';

import {
    type AlgorithmCatalog,
    CatalogApi,
    type Topic,
    type TopicWrite,
    isTopicWrite,
    topicLimits,
    topicTypes,
} from '@entities/algorithm-catalog';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService, type TranslationKey } from '@shared/lib';
import {
    Badge,
    type BreadcrumbItem,
    Breadcrumbs,
    Button,
    FieldFeedback,
    MarkdownEditor,
    MarkdownViewer,
    Select,
    Textarea,
} from '@shared/ui';

type TopicState =
    | { readonly status: 'loading' | 'not-found' | 'error' }
    | {
          readonly status: 'ready';
          readonly catalog: AlgorithmCatalog;
          readonly topic: Topic | null;
      };

function formValue(topic: Topic | null, categoryIds: readonly string[] = []): TopicWrite {
    return {
        title: topic?.title ?? '',
        summary: topic?.summary ?? '',
        type: topic?.type ?? 'algorithm',
        categoryIds: topic?.categoryIds ?? categoryIds,
        theory: topic?.theory ?? '',
        implementation: topic?.implementation ?? '',
        timeComplexity: topic?.timeComplexity ?? '',
        spaceComplexity: topic?.spaceComplexity ?? '',
        status: topic?.status ?? 'draft',
    };
}

@Component({
    selector: 'app-algorithm-topic',
    imports: [
        FieldFeedback,
        Breadcrumbs,
        Badge,
        Button,
        FormField,
        MarkdownEditor,
        MarkdownViewer,
        RouterLink,
        Select,
        Textarea,
    ],
    templateUrl: './algorithm-topic.html',
    styleUrl: './algorithm-topic.scss',
    host: { '(window:beforeunload)': 'beforeUnload($event)' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlgorithmTopic {
    private readonly api = inject(CatalogApi);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly i18n = inject(LanguageService);
    protected readonly catalogUrl = pageUrl(pageRoutes.algorithms);
    protected readonly editing = this.route.snapshot.data['mode'] === 'edit';
    protected readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
        requireSync: true,
    });
    private readonly selectedCategory = this.route.snapshot.queryParamMap.get('category');
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ id: this.id(), refresh: this.refresh() }));
    protected readonly state = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ id }) =>
                forkJoin({
                    catalog: this.api.list(),
                    topic: id ? this.api.topic(id) : of(null),
                }).pipe(
                    map(({ catalog, topic }): TopicState => ({ status: 'ready', catalog, topic })),
                    catchError((error: unknown) =>
                        of<TopicState>({
                            status:
                                error instanceof ApiError && error.kind === 'not-found'
                                    ? 'not-found'
                                    : 'error',
                        }),
                    ),
                    startWith<TopicState>({ status: 'loading' }),
                ),
            ),
        ),
        { initialValue: { status: 'loading' } as TopicState },
    );

    protected readonly categories = computed(() => {
        const state = this.state();
        return state.status === 'ready' ? state.catalog.categories : [];
    });
    private readonly initial = computed(() => {
        const state = this.state();
        return state.status === 'ready'
            ? formValue(
                  state.topic,
                  state.catalog.categories
                      .filter((c) => c.id === this.selectedCategory)
                      .map((c) => c.id),
              )
            : formValue(null);
    });
    protected readonly value = linkedSignal(() => this.initial());
    private readonly baseline = linkedSignal(() => this.initial());
    protected readonly fields = form(this.value, (path) => {
        required(path.title);
        validate(path.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        required(path.type);
        required(path.status);
        required(path.summary, { when: ({ valueOf }) => valueOf(path.status) === 'published' });
        required(path.theory, { when: ({ valueOf }) => valueOf(path.status) === 'published' });
        validate(path.summary, ({ value, valueOf }) =>
            valueOf(path.status) !== 'published' || value().trim() ? null : { kind: 'blank' },
        );
        validate(path.theory, ({ value, valueOf }) =>
            valueOf(path.status) !== 'published' || value().trim() ? null : { kind: 'blank' },
        );
        validate(path.categoryIds, ({ value }) =>
            value().length > 0 && value().length <= topicLimits.categories
                ? null
                : { kind: 'categories' },
        );
        maxLength(path.title, topicLimits.title);
        maxLength(path.summary, topicLimits.summary);
        maxLength(path.theory, topicLimits.theory);
        maxLength(path.implementation, topicLimits.implementation);
        maxLength(path.timeComplexity, topicLimits.complexity);
        maxLength(path.spaceComplexity, topicLimits.complexity);
    });
    protected readonly pending = signal(false);
    protected readonly invalid = signal(false);
    protected readonly error = signal<TranslationKey | null>(null);
    protected readonly typeOptions = computed(() =>
        topicTypes.map((value) => ({
            value,
            label: this.i18n.translate(`algorithms.filter.${value}`),
        })),
    );
    protected readonly statusOptions = computed(() =>
        (this.value().status === 'archived'
            ? (['archived'] as const)
            : (['draft', 'published'] as const)
        ).map((value) => ({
            value,
            label: this.i18n.translate(`blog.status.${value}`),
        })),
    );
    protected readonly relatedCategories = computed(() => {
        const state = this.state();
        return state.status === 'ready'
            ? state.catalog.categories.filter((category) =>
                  state.topic?.categoryIds.includes(category.id),
              )
            : [];
    });
    protected readonly relatedProblems = computed(() => {
        const state = this.state();
        return state.status === 'ready'
            ? [...state.catalog.problems, ...(state.catalog.archivedProblems ?? [])].filter(
                  (problem) => !!state.topic && problem.topicIds.includes(state.topic.id),
              )
            : [];
    });
    protected readonly backUrl = computed(() =>
        this.editing && this.id()
            ? [this.catalogUrl, 'topics', this.id()]
            : this.categories().some((category) => category.id === this.selectedCategory)
              ? [this.catalogUrl, 'categories', this.selectedCategory]
              : [this.catalogUrl],
    );
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => {
        const state = this.state();
        const topic = state.status === 'ready' ? state.topic : null;
        const category =
            this.categories().find(
                (item) =>
                    item.id === this.selectedCategory &&
                    (!topic || topic.categoryIds.includes(item.id)),
            ) ?? this.relatedCategories()[0];
        return [
            { label: this.i18n.translate('page.algorithms'), link: this.catalogUrl },
            ...(category
                ? [{ label: category.name, link: [this.catalogUrl, 'categories', category.id] }]
                : []),
            ...(topic && this.editing
                ? [{ label: topic.title, link: [this.catalogUrl, 'topics', topic.id] }]
                : []),
            {
                label: this.editing
                    ? this.i18n.translate(
                          this.id() ? 'algorithms.topic.edit' : 'algorithms.topic.new',
                      )
                    : (topic?.title ?? this.i18n.translate('algorithms.topic.notFound')),
            },
        ];
    });
    private readonly dirty = computed(
        () => this.editing && JSON.stringify(this.value()) !== JSON.stringify(this.baseline()),
    );

    canLeave(): boolean {
        return (
            !this.pending() &&
            (!this.dirty() || window.confirm(this.i18n.translate('blog.editor.discard')))
        );
    }

    protected beforeUnload(event: BeforeUnloadEvent): void {
        if (this.dirty() || this.pending()) event.preventDefault();
    }

    protected retry(): void {
        this.error.set(null);
        this.refresh.update((value) => value + 1);
    }

    protected toggleCategory(id: string, checked: boolean): void {
        this.value.update((value) => ({
            ...value,
            categoryIds: checked
                ? [...new Set([...value.categoryIds, id])]
                : value.categoryIds.filter((item) => item !== id),
        }));
    }

    protected save(event: Event): void {
        event.preventDefault();
        if (this.pending()) return;
        const value = this.value();
        this.error.set(null);
        if (this.fields().invalid() || !isTopicWrite(value)) {
            this.invalid.set(true);
            return;
        }
        this.invalid.set(false);
        this.pending.set(true);
        const id = this.id();
        (id ? this.api.updateTopic(id, value) : this.api.createTopic(value))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (topic) => {
                    const saved = formValue(topic);
                    this.value.set(saved);
                    this.baseline.set(saved);
                    this.pending.set(false);
                    void this.router.navigate([this.catalogUrl, 'topics', topic.id], {
                        queryParamsHandling: 'preserve',
                    });
                },
                error: () => this.fail('algorithms.actionError'),
            });
    }

    protected changeStatus(status: 'archived' | 'draft'): void {
        const id = this.id();
        if (!id || this.pending()) return;
        this.pending.set(true);
        this.error.set(null);
        this.api
            .changeTopicStatus(id, status)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    this.retry();
                },
                error: () => this.fail('algorithms.actionError'),
            });
    }

    protected remove(): void {
        const id = this.id();
        if (
            !id ||
            this.pending() ||
            !window.confirm(this.i18n.translate('algorithms.topic.deleteConfirm'))
        )
            return;
        this.pending.set(true);
        this.error.set(null);
        this.api
            .deleteTopic(id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    void this.router.navigate(this.backUrl());
                },
                error: (error: unknown) =>
                    this.fail(
                        error instanceof ApiError && error.status === 409
                            ? 'algorithms.topic.inUse'
                            : 'algorithms.actionError',
                    ),
            });
    }

    private fail(message: TranslationKey): void {
        this.pending.set(false);
        this.error.set(message);
    }
}
