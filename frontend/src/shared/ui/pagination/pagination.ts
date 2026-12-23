import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

@Component({
    selector: 'app-pagination',
    templateUrl: './pagination.html',
    styleUrl: './pagination.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pagination {
    readonly page = model(1);
    readonly total = input.required<number>();
    readonly pageSize = input(20);
    readonly ariaLabel = input.required<string>();
    readonly previousLabel = input.required<string>();
    readonly nextLabel = input.required<string>();

    protected readonly pageCount = computed(() =>
        Math.max(1, Math.ceil(Math.max(0, this.total()) / Math.max(1, this.pageSize()))),
    );
    protected readonly current = computed(() =>
        Math.min(Math.max(this.page(), 1), this.pageCount()),
    );

    protected move(delta: number): void {
        this.page.set(Math.min(Math.max(this.current() + delta, 1), this.pageCount()));
    }
}
