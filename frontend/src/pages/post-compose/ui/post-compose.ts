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

import { catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';

import { PostEditor, type PostEditorValue } from '@widgets/post-editor';

import {
    type ClassificationCreated,
    PostClassificationManager,
} from '@features/post-classification';

import {
    PostApi,
    type PostDetail,
    type PostFilters,
    type PostWrite,
    defaultPostTypes,
    parseTags,
} from '@entities/post';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib';
import { type BreadcrumbItem, Breadcrumbs, Button } from '@shared/ui';

type ComposeState =
    | { readonly status: 'loading' | 'not-found' | 'error' }
    | { readonly status: 'ready'; readonly filters: PostFilters; readonly post: PostDetail | null };

function formValue(post: PostDetail | null, defaultType = 'article'): PostEditorValue {
    return post
        ? {
              title: post.title,
              excerpt: post.excerpt,
              content: post.content,
              type: post.type,
              categoryId: post.category.id,
              additionalCategoryIds: (post.categories ?? [])
                  .filter((category) => category.id !== post.category.id)
                  .map((category) => category.id),
              tags: post.tags.join(', '),
              status: post.status,
          }
        : {
              title: '',
              excerpt: '',
              content: '',
              type: defaultType,
              categoryId: '',
              additionalCategoryIds: [],
              tags: '',
              status: 'draft',
          };
}

@Component({
    selector: 'app-post-compose',
    imports: [Breadcrumbs, Button, PostClassificationManager, PostEditor, RouterLink],
    templateUrl: './post-compose.html',
    styleUrl: './post-compose.scss',
    host: { '(window:beforeunload)': 'beforeUnload($event)' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostCompose {
    private readonly api = inject(PostApi);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly i18n = inject(LanguageService);
    protected readonly id = toSignal(this.route.paramMap.pipe(map((params) => params.get('id'))), {
        requireSync: true,
    });
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ id: this.id(), refresh: this.refresh() }));
    protected readonly state = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ id }) =>
                forkJoin({
                    filters: this.api.filters(),
                    post: id ? this.api.detail(id) : of(null),
                }).pipe(
                    map(({ filters, post }): ComposeState => ({ status: 'ready', filters, post })),
                    catchError((error: unknown) =>
                        of<ComposeState>({
                            status:
                                error instanceof ApiError && error.kind === 'not-found'
                                    ? 'not-found'
                                    : 'error',
                        }),
                    ),
                    startWith<ComposeState>({ status: 'loading' }),
                ),
            ),
        ),
        { initialValue: { status: 'loading' } as ComposeState },
    );
    private readonly initial = computed(() => {
        const state = this.state();
        if (state.status !== 'ready') return formValue(null);
        const types = state.filters.types ?? defaultPostTypes();
        return formValue(
            state.post,
            types.find((type) => type.id === 'article')?.id ?? types[0]?.id ?? '',
        );
    });
    private readonly baseline = linkedSignal(() => this.initial());
    protected readonly value = linkedSignal(() => this.initial());
    protected readonly pending = signal(false);
    protected readonly failed = signal(false);
    protected readonly classificationBusy = signal(false);
    protected readonly classifications = linkedSignal<PostFilters>(() => {
        const state = this.state();
        return state.status === 'ready' ? state.filters : { categories: [], tags: [] };
    });
    protected readonly types = computed(() => this.classifications().types ?? defaultPostTypes());
    protected readonly saving = computed(() => this.pending() || this.classificationBusy());
    protected readonly backUrl = computed(() =>
        this.id() ? [pageUrl(pageRoutes.blog), this.id()] : [pageUrl(pageRoutes.blog)],
    );
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => {
        const state = this.state();
        return [
            { label: this.i18n.translate('page.blog'), link: pageUrl(pageRoutes.blog) },
            ...(state.status === 'ready' && state.post
                ? [{ label: state.post.title, link: this.backUrl() }]
                : []),
            { label: this.i18n.translate(this.id() ? 'page.postEdit' : 'page.postNew') },
        ];
    });
    private readonly dirty = computed(
        () => JSON.stringify(this.value()) !== JSON.stringify(this.baseline()),
    );

    canLeave(): boolean {
        if (this.saving()) return false;
        return !this.dirty() || window.confirm(this.i18n.translate('blog.editor.discard'));
    }

    protected beforeUnload(event: BeforeUnloadEvent): void {
        if (this.dirty() || this.saving()) event.preventDefault();
    }

    protected retry(): void {
        this.refresh.update((count) => count + 1);
    }

    protected addClassification({ kind, item }: ClassificationCreated): void {
        const current = this.classifications();
        if (kind === 'categories') {
            this.classifications.set({ ...current, categories: [...current.categories, item] });
            this.value.update((value) => ({
                ...value,
                categoryId: item.id,
                additionalCategoryIds: value.categoryId
                    ? [...new Set([...value.additionalCategoryIds, value.categoryId])]
                    : value.additionalCategoryIds,
            }));
        } else if (kind === 'types') {
            this.classifications.set({ ...current, types: [...this.types(), item] });
            this.value.update((value) => ({ ...value, type: item.id }));
        } else {
            this.classifications.set({
                ...current,
                tags: [...current.tags, item.title],
                tagDefinitions: [...(current.tagDefinitions ?? []), item],
            });
            this.value.update((value) => ({
                ...value,
                tags: [...new Set([...parseTags(value.tags), item.title])].join(', '),
            }));
        }
    }

    protected save(payload: PostWrite): void {
        if (this.saving()) return;
        this.pending.set(true);
        this.failed.set(false);
        const id = this.id();
        const request = id ? this.api.update(id, payload) : this.api.create(payload);
        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (post) => {
                const value = formValue(post);
                this.value.set(value);
                this.baseline.set(value);
                this.pending.set(false);
                void this.router.navigate([pageUrl(pageRoutes.blog), post.id], {
                    queryParamsHandling: 'preserve',
                });
            },
            error: () => {
                this.pending.set(false);
                this.failed.set(true);
            },
        });
    }
}
