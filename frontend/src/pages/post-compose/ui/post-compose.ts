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

import { PostEditor, type PostEditorValue } from '@widgets/post-editor';

import {
    PostApi,
    type PostCategory,
    type PostDetail,
    type PostFilters,
    type PostWrite,
} from '@entities/post';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService, type TranslationKey } from '@shared/lib';
import { Button } from '@shared/ui';

type ComposeState =
    | { readonly status: 'loading' | 'not-found' | 'error' }
    | { readonly status: 'ready'; readonly filters: PostFilters; readonly post: PostDetail | null };

function formValue(post: PostDetail | null): PostEditorValue {
    return post
        ? {
              title: post.title,
              excerpt: post.excerpt,
              content: post.content,
              type: post.type,
              categoryId: post.category.id,
              tags: post.tags.join(', '),
              status: post.status,
          }
        : {
              title: '',
              excerpt: '',
              content: '',
              type: 'article',
              categoryId: '',
              tags: '',
              status: 'draft',
          };
}

@Component({
    selector: 'app-post-compose',
    imports: [Button, FormField, PostEditor, RouterLink],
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
        return formValue(state.status === 'ready' ? state.post : null);
    });
    private readonly baseline = linkedSignal(() => this.initial());
    protected readonly value = linkedSignal(() => this.initial());
    protected readonly pending = signal(false);
    protected readonly failed = signal(false);
    protected readonly creatingCategory = signal(false);
    protected readonly categoryName = signal({ title: '' });
    protected readonly categoryFields = form(this.categoryName, (path) => {
        required(path.title);
        maxLength(path.title, 80);
        validate(path.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
    });
    private readonly newCategories = linkedSignal<readonly PostCategory[]>(() => {
        this.id();
        return [];
    });
    protected readonly categories = computed(() => {
        const result = this.state();
        return result.status === 'ready'
            ? [...result.filters.categories, ...this.newCategories()].sort((a, b) =>
                  a.title.localeCompare(b.title),
              )
            : [];
    });
    protected readonly categoryError = signal<TranslationKey | null>(null);
    protected readonly backUrl = computed(() =>
        this.id() ? [pageUrl(pageRoutes.blog), this.id()] : [pageUrl(pageRoutes.blog)],
    );
    private readonly dirty = computed(
        () => JSON.stringify(this.value()) !== JSON.stringify(this.baseline()),
    );

    canLeave(): boolean {
        if (this.pending()) return false;
        return !this.dirty() || window.confirm(this.i18n.translate('blog.editor.discard'));
    }

    protected beforeUnload(event: BeforeUnloadEvent): void {
        if (this.dirty() || this.pending()) event.preventDefault();
    }

    protected retry(): void {
        this.refresh.update((count) => count + 1);
    }

    protected beginCategory(): void {
        this.creatingCategory.set(true);
        this.categoryName.set({ title: '' });
        this.categoryError.set(null);
    }

    protected cancelCategory(): void {
        this.creatingCategory.set(false);
        this.categoryError.set(null);
    }

    protected saveCategory(event: Event): void {
        event.preventDefault();
        if (this.pending()) return;
        if (this.categoryFields().invalid()) {
            this.categoryError.set('algorithms.invalid');
            return;
        }
        this.pending.set(true);
        this.categoryError.set(null);
        this.api
            .createCategory(this.categoryName().title.trim())
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: (category) => {
                    this.newCategories.update((items) => [...items, category]);
                    this.value.update((value) => ({ ...value, categoryId: category.id }));
                    this.pending.set(false);
                    this.cancelCategory();
                },
                error: (error: unknown) => {
                    this.pending.set(false);
                    this.categoryError.set(
                        error instanceof ApiError && error.status === 409
                            ? 'algorithms.duplicate'
                            : 'algorithms.actionError',
                    );
                },
            });
    }

    protected save(payload: PostWrite): void {
        if (this.pending()) return;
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
