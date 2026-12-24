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
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { catchError, map, of, startWith, switchMap } from 'rxjs';

import {
    type PostDetail as Material,
    PostApi,
    type PostStatus,
    type PostSummary,
    postTypeLabel,
} from '@entities/post';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib';
import { Badge, type BreadcrumbItem, Breadcrumbs, Button, MarkdownViewer } from '@shared/ui';

type DetailState =
    | { readonly status: 'loading' | 'not-found' | 'error' }
    | { readonly status: 'success'; readonly data: Material };

@Component({
    selector: 'app-post-detail',
    imports: [Breadcrumbs, Badge, Button, DatePipe, MarkdownViewer, RouterLink],
    templateUrl: './post-detail.html',
    styleUrl: './post-detail.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostDetail {
    private readonly api = inject(PostApi);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly pending = signal(false);
    protected readonly actionFailed = signal(false);
    private readonly id = toSignal(
        this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
        { requireSync: true },
    );
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ id: this.id(), refresh: this.refresh() }));

    protected readonly i18n = inject(LanguageService);
    protected readonly listUrl = pageUrl(pageRoutes.blog);
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => {
        const state = this.result();
        return [
            { label: this.i18n.translate('page.blog'), link: this.listUrl },
            {
                label:
                    state.status === 'success'
                        ? state.data.title
                        : this.i18n.translate('page.postDetail'),
            },
        ];
    });
    protected readonly result = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ id }) =>
                this.api.detail(id).pipe(
                    map((data): DetailState => ({ status: 'success', data })),
                    catchError((error: unknown) =>
                        of<DetailState>({
                            status:
                                error instanceof ApiError && error.kind === 'not-found'
                                    ? 'not-found'
                                    : 'error',
                        }),
                    ),
                    startWith<DetailState>({ status: 'loading' }),
                ),
            ),
        ),
        { initialValue: { status: 'loading' } as DetailState },
    );

    protected typeLabel(post: PostSummary): string {
        return postTypeLabel(post, this.i18n);
    }

    protected statusLabel(status: PostStatus): string {
        return this.i18n.translate(`blog.status.${status}`);
    }

    protected changeStatus(status: 'archived' | 'draft'): void {
        if (this.pending()) return;
        this.pending.set(true);
        this.actionFailed.set(false);
        const id = this.id();
        this.api
            .changeStatus(id, status)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    if (this.id() === id) this.retry();
                },
                error: () => this.failAction(),
            });
    }

    protected delete(): void {
        if (this.pending() || !window.confirm(this.i18n.translate('blog.action.deleteConfirm')))
            return;
        this.pending.set(true);
        this.actionFailed.set(false);
        const id = this.id();
        this.api
            .delete(id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.pending.set(false);
                    if (this.id() === id)
                        void this.router.navigate([this.listUrl], {
                            queryParamsHandling: 'preserve',
                        });
                },
                error: () => this.failAction(),
            });
    }

    private failAction(): void {
        this.pending.set(false);
        this.actionFailed.set(true);
    }

    protected retry(): void {
        this.refresh.update((count) => count + 1);
    }
}
