import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { PinMaterial } from '@features/pin-material';

import { type PostStatus, type PostSummary, postTypeLabel } from '@entities/post';

import { LanguageService } from '@shared/lib/i18n';
import { Badge } from '@shared/ui/badge';

@Component({
    selector: 'app-post-list',
    imports: [Badge, DatePipe, PinMaterial, RouterLink],
    templateUrl: './post-list.html',
    styleUrl: './post-list.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostList {
    readonly posts = input.required<readonly PostSummary[]>();
    readonly pinChanged = output<void>();
    protected readonly pinBusy = signal(false);
    protected readonly i18n = inject(LanguageService);

    protected typeLabel(post: PostSummary): string {
        return postTypeLabel(post, this.i18n);
    }

    protected statusLabel(status: PostStatus): string {
        return this.i18n.translate(`blog.status.${status}`);
    }
}
