import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';

import type { PostStatus, PostSummary } from '@entities/post';

import { LanguageService } from '@shared/lib';
import { Badge } from '@shared/ui';

@Component({
    selector: 'app-post-list',
    imports: [Badge, DatePipe],
    templateUrl: './post-list.html',
    styleUrl: './post-list.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostList {
    readonly posts = input.required<readonly PostSummary[]>();
    private readonly i18n = inject(LanguageService);

    protected statusLabel(status: PostStatus): string {
        return this.i18n.translate(`blog.status.${status}`);
    }
}
