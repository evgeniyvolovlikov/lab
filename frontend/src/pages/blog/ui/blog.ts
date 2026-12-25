import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    linkedSignal,
    signal,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { map, switchMap } from 'rxjs';

import { PostList } from '@widgets/post-list';

import { PostClassificationManager } from '@features/post-classification';

import {
    PostApi,
    type PostFilters,
    type PostQuery,
    type PostSort,
    type PostStatusFilter,
    type PostTypeFilter,
    classificationLabel,
    defaultPostTypes,
    parsePostQuery,
    postSorts,
    postStatusFilters,
} from '@entities/post';

import { type LoadState, loadState, loadingState } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib/i18n';
import { Button } from '@shared/ui/button';
import { Pagination } from '@shared/ui/pagination';
import { Select, type SelectOption } from '@shared/ui/select';
import { type TabItem, Tabs } from '@shared/ui/tabs';

@Component({
    selector: 'app-blog',
    imports: [Button, Pagination, PostClassificationManager, PostList, RouterLink, Select, Tabs],
    templateUrl: './blog.html',
    styleUrl: './blog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Blog {
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly api = inject(PostApi);

    protected readonly newUrl = pageUrl(pageRoutes.postNew);
    protected readonly i18n = inject(LanguageService);
    protected readonly query = toSignal(this.route.queryParamMap.pipe(map(parsePostQuery)), {
        requireSync: true,
    });
    private readonly searchQuery = computed(() => this.query().q);
    protected readonly search = linkedSignal(() => this.searchQuery());
    private readonly refresh = signal(0);
    private readonly filtersRefresh = signal(0);

    private readonly request = computed(() => ({ query: this.query(), refresh: this.refresh() }));
    protected readonly result = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ query }) => loadState(() => this.api.list(query))),
        ),
        { initialValue: loadingState },
    );
    protected readonly filters = toSignal(
        toObservable(this.filtersRefresh).pipe(
            switchMap(() => loadState(() => this.api.filters())),
        ),
        { initialValue: loadingState },
    );

    protected readonly classificationFilters = linkedSignal<
        LoadState<PostFilters>,
        PostFilters | null
    >({
        source: this.filters,
        computation: (state, previous) =>
            state.kind === 'ready' ? state.data : (previous?.value ?? null),
    });

    protected readonly tabs = computed<readonly TabItem<PostStatusFilter>[]>(() =>
        postStatusFilters.map((value) => ({
            value,
            label: this.i18n.translate(`blog.status.${value}`),
        })),
    );
    protected readonly typeOptions = computed<readonly SelectOption<PostTypeFilter>[]>(() =>
        this.typeFilterOptions(),
    );
    protected readonly sortOptions = computed<readonly SelectOption<PostSort>[]>(() =>
        postSorts.map((value) => ({ value, label: this.i18n.translate(`blog.sort.${value}`) })),
    );
    protected readonly categoryOptions = computed<readonly SelectOption[]>(() => {
        const state = this.filters();
        const options: SelectOption[] = [
            { value: '', label: this.i18n.translate('blog.category.all') },
        ];
        if (state.kind === 'ready') {
            options.push(
                ...state.data.categories.map((category) => ({
                    value: category.id,
                    label: category.title,
                })),
            );
        }
        return this.includeSelected(options, this.query().category);
    });
    protected readonly tagOptions = computed<readonly SelectOption[]>(() => {
        const state = this.filters();
        const options: SelectOption[] = [{ value: '', label: this.i18n.translate('blog.tag.all') }];
        if (state.kind === 'ready') {
            options.push(...state.data.tags.map((tag) => ({ value: tag, label: tag })));
        }
        return this.includeSelected(options, this.query().tag);
    });

    private typeFilterOptions(): readonly SelectOption[] {
        const state = this.filters();
        const types =
            state.kind === 'ready' ? (state.data.types ?? defaultPostTypes()) : defaultPostTypes();
        return this.includeSelected(
            [
                { value: 'all', label: this.i18n.translate('blog.type.all') },
                ...types.map((item) => ({
                    value: item.id,
                    label: classificationLabel(item, this.i18n),
                })),
            ],
            this.query().type,
        );
    }

    protected classificationsChanged(): void {
        this.retryFilters();
        this.retry();
    }

    protected setSearch(event: Event): void {
        this.search.set((event.target as HTMLInputElement).value);
    }

    protected submitSearch(event: Event): void {
        event.preventDefault();
        this.updateFilters({ q: this.search().trim() });
    }

    protected updateFilters(patch: Partial<Omit<PostQuery, 'page'>>): void {
        this.navigate({ ...this.query(), ...patch, page: 1 });
    }

    protected reset(): void {
        this.search.set('');
        this.navigate(parsePostQuery(new URLSearchParams()));
    }

    protected changePage(page: number): void {
        this.navigate({ ...this.query(), page });
    }

    protected pinChanged(): void {
        if (this.query().page === 1) this.retry();
        else this.changePage(1);
    }

    protected retry(): void {
        this.refresh.update((value) => value + 1);
    }

    protected retryFilters(): void {
        this.filtersRefresh.update((value) => value + 1);
    }

    private navigate(query: PostQuery): void {
        void this.router.navigate([], {
            relativeTo: this.route,
            queryParams: {
                status: query.status === 'all' ? null : query.status,
                type: query.type === 'all' ? null : query.type,
                q: query.q || null,
                category: query.category || null,
                tag: query.tag || null,
                sort: query.sort === 'newest' ? null : query.sort,
                page: query.page === 1 ? null : query.page,
            },
        });
    }

    private includeSelected(options: SelectOption[], selected: string): readonly SelectOption[] {
        return options.some((option) => option.value === selected)
            ? options
            : [...options, { value: selected, label: selected }];
    }
}
