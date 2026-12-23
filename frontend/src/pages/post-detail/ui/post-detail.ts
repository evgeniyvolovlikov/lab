import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { catchError, map, of, startWith, switchMap } from 'rxjs';

import {
    type PostDetail as Material,
    PostApi,
    type PostStatus,
    type PostType,
} from '@entities/post';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService } from '@shared/lib';
import { Badge, Button, MarkdownViewer } from '@shared/ui';

type DetailState =
    | { readonly status: 'loading' | 'not-found' | 'error' }
    | { readonly status: 'success'; readonly data: Material };

@Component({
    selector: 'app-post-detail',
    imports: [Badge, Button, DatePipe, MarkdownViewer, RouterLink],
    templateUrl: './post-detail.html',
    styleUrl: './post-detail.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostDetail {
    private readonly api = inject(PostApi);
    private readonly route = inject(ActivatedRoute);
    private readonly id = toSignal(
        this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
        { requireSync: true },
    );
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({ id: this.id(), refresh: this.refresh() }));

    protected readonly i18n = inject(LanguageService);
    protected readonly listUrl = pageUrl(pageRoutes.blog);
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

    protected typeLabel(type: PostType): string {
        return this.i18n.translate(`blog.type.${type}`);
    }

    protected statusLabel(status: PostStatus): string {
        return this.i18n.translate(`blog.status.${status}`);
    }

    protected retry(): void {
        this.refresh.update((count) => count + 1);
    }
}
