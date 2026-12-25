import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    input,
    output,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { PostApi, type PostSummary } from '@entities/post';

import { LanguageService } from '@shared/lib/i18n';
import { Icon } from '@shared/ui/icon';

@Component({
    selector: 'app-pin-material',
    imports: [Icon],
    templateUrl: './pin-material.html',
    styleUrl: './pin-material.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PinMaterial {
    readonly post = input.required<PostSummary>();
    readonly disabled = input(false);
    readonly changed = output<void>();
    readonly busy = output<boolean>();

    private readonly api = inject(PostApi);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly i18n = inject(LanguageService);
    protected readonly pending = signal(false);
    protected readonly failed = signal(false);
    protected readonly pinned = computed(() => Boolean(this.post().pinnedAt));
    protected readonly label = computed(() =>
        this.i18n.translate(this.pinned() ? 'blog.unpin' : 'blog.pin'),
    );

    protected toggle(): void {
        if (this.pending() || this.disabled()) return;
        this.pending.set(true);
        this.failed.set(false);
        this.busy.emit(true);

        this.api
            .setPinned(this.post().id, !this.pinned())
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.finish();
                    this.changed.emit();
                },
                error: () => {
                    this.failed.set(true);
                    this.finish();
                },
            });
    }

    private finish(): void {
        this.pending.set(false);
        this.busy.emit(false);
    }
}
