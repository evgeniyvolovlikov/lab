import { NgTemplateOutlet } from '@angular/common';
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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { catchError, map, of, startWith, switchMap } from 'rxjs';

import {
    type AlgorithmCatalog,
    CatalogApi,
    type CatalogFilter,
    type CategoryWrite,
    categoryLimits,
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
    type TabItem,
    Tabs,
} from '@shared/ui';

type LoadState =
    | { readonly kind: 'loading' | 'error' }
    | { readonly kind: 'ready'; readonly data: AlgorithmCatalog };
const emptyCatalog: AlgorithmCatalog = { categories: [], topics: [], problems: [], solvedCount: 0 };
const filters: readonly CatalogFilter[] = ['categories', 'algorithm', 'data-structure', 'archived'];
const searchMatches = (q: string, ...values: string[]): boolean =>
    values.some((value) => value.toLowerCase().includes(q));

@Component({
    selector: 'app-algorithms',
    imports: [
        FieldFeedback,
        Breadcrumbs,
        Badge,
        Button,
        FormField,
        NgTemplateOutlet,
        RouterLink,
        Tabs,
    ],
    templateUrl: './algorithms.html',
    styleUrl: './algorithms.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Algorithms {
    private readonly api = inject(CatalogApi);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly i18n = inject(LanguageService);
    protected readonly catalogUrl = pageUrl(pageRoutes.algorithms);
    protected readonly topicNewUrl = pageUrl(pageRoutes.algorithmTopicNew);
    protected readonly categoryId = toSignal(
        this.route.paramMap.pipe(map((params) => params.get('id'))),
        { requireSync: true },
    );
    private readonly refresh = signal(0);
    protected readonly state = toSignal(
        toObservable(this.refresh).pipe(
            switchMap(() =>
                this.api.list().pipe(
                    map((data): LoadState => ({ kind: 'ready', data })),
                    catchError(() => of<LoadState>({ kind: 'error' })),
                    startWith<LoadState>({ kind: 'loading' }),
                ),
            ),
        ),
        { initialValue: { kind: 'loading' } as LoadState },
    );
    protected readonly catalog = computed(() => {
        const state = this.state();
        return state.kind === 'ready' ? state.data : emptyCatalog;
    });
    protected readonly category = computed(() =>
        this.catalog().categories.find((item) => item.id === this.categoryId()),
    );
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => [
        { label: this.i18n.translate('page.algorithms'), link: this.catalogUrl },
        { label: this.category()?.name ?? this.i18n.translate('algorithms.notFound') },
    ]);
    protected readonly search = signal('');
    protected readonly filter = signal<CatalogFilter>('categories');
    protected readonly tabs = computed<readonly TabItem<CatalogFilter>[]>(() =>
        filters.map((value) => ({
            value,
            label: this.i18n.translate(`algorithms.filter.${value}`),
        })),
    );
    private readonly query = computed(() => this.search().trim().toLowerCase());
    protected readonly categories = computed(() =>
        this.catalog().categories.filter((item) =>
            searchMatches(this.query(), item.name, item.description),
        ),
    );
    protected readonly topics = computed(() =>
        (this.filter() === 'archived' && !this.categoryId()
            ? (this.catalog().archivedTopics ?? [])
            : this.catalog().topics
        ).filter(
            (item) =>
                (!this.categoryId() || item.categoryIds.includes(this.categoryId()!)) &&
                (this.categoryId() ||
                    this.filter() === 'categories' ||
                    this.filter() === 'archived' ||
                    item.type === this.filter()) &&
                searchMatches(this.query(), item.title, item.summary),
        ),
    );
    protected readonly problemCounts = computed(() => {
        const counts = new Map<string, number>();
        for (const problem of this.catalog().problems) {
            for (const id of problem.topicIds) counts.set(id, (counts.get(id) ?? 0) + 1);
        }
        return counts;
    });
    protected readonly algorithmCount = computed(
        () => this.catalog().topics.filter((item) => item.type === 'algorithm').length,
    );
    protected readonly structureCount = computed(
        () => this.catalog().topics.filter((item) => item.type === 'data-structure').length,
    );

    protected readonly editing = signal<'create' | 'edit' | null>(null);
    protected readonly value = signal<CategoryWrite>({ name: '', description: '' });
    protected readonly fields = form(this.value, (path) => {
        required(path.name);
        maxLength(path.name, categoryLimits.name);
        validate(path.name, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        maxLength(path.description, categoryLimits.description);
    });
    protected readonly pending = signal(false);
    protected readonly submitted = signal(false);
    protected readonly error = signal<TranslationKey | null>(null);

    protected setSearch(event: Event): void {
        this.search.set((event.target as HTMLInputElement).value);
    }

    protected reload(): void {
        this.refresh.update((count) => count + 1);
    }

    protected begin(mode: 'create' | 'edit'): void {
        const category = mode === 'edit' ? this.category() : undefined;
        this.value.set({ name: category?.name ?? '', description: category?.description ?? '' });
        this.submitted.set(false);
        this.error.set(null);
        this.editing.set(mode);
    }

    protected cancel(): void {
        this.editing.set(null);
        this.error.set(null);
    }

    protected save(event: Event): void {
        event.preventDefault();
        if (this.pending() || !this.editing()) return;
        this.submitted.set(true);
        if (this.fields().invalid()) return;
        const id = this.editing() === 'edit' ? this.categoryId() : null;
        const value = this.value();
        this.pending.set(true);
        this.error.set(null);
        (id ? this.api.updateCategory(id, value) : this.api.createCategory(value))
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (category) => {
                    this.pending.set(false);
                    this.cancel();
                    this.reload();
                    void this.router.navigate([this.catalogUrl, 'categories', category.id]);
                },
                error: (error: unknown) => this.fail(error, 'algorithms.duplicate'),
            });
    }

    protected remove(): void {
        const category = this.category();
        if (
            !category ||
            this.pending() ||
            !window.confirm(this.i18n.translate('algorithms.deleteConfirm'))
        )
            return;
        this.pending.set(true);
        this.error.set(null);
        this.api
            .deleteCategory(category.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    this.reload();
                    void this.router.navigate([this.catalogUrl]);
                },
                error: (error: unknown) => this.fail(error, 'algorithms.categoryInUse'),
            });
    }

    private fail(error: unknown, conflict: TranslationKey): void {
        this.pending.set(false);
        this.error.set(
            error instanceof ApiError && error.status === 409 ? conflict : 'algorithms.actionError',
        );
    }
}
