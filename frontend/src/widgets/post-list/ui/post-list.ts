import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { PostStatus, PostSummary, PostType } from '@entities/post';

import { LanguageService } from '@shared/lib';
import { Badge } from '@shared/ui';

@Component({
    selector: 'app-post-list',
    imports: [Badge, DatePipe, RouterLink],
    templateUrl: './post-list.html',
    styleUrl: './post-list.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostList {
    readonly posts = input.required<readonly PostSummary[]>();
    private readonly i18n = inject(LanguageService);

    protected typeLabel(type: PostType): string {
        return this.i18n.translate(`blog.type.${type}`);
    }

    protected statusLabel(status: PostStatus): string {
        return this.i18n.translate(`blog.status.${status}`);
    }
}
