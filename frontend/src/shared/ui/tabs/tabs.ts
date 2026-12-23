import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    input,
    model,
} from '@angular/core';

export interface TabItem<T extends string = string> {
    readonly value: T;
    readonly label: string;
    readonly disabled?: boolean;
}

@Component({
    selector: 'app-tabs',
    templateUrl: './tabs.html',
    styleUrl: './tabs.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tabs<T extends string> {
    readonly items = input.required<readonly TabItem<T>[]>();
    readonly value = model.required<T>();
    readonly idPrefix = input.required<string>();
    readonly ariaLabel = input.required<string>();

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    protected select(item: TabItem<T>): void {
        if (!item.disabled) {
            this.value.set(item.value);
        }
    }

    protected navigate(event: KeyboardEvent, item: TabItem<T>): void {
        const enabled = this.items().filter((tab) => !tab.disabled);
        const index = enabled.indexOf(item);
        let next: TabItem<T> | undefined;

        switch (event.key) {
            case 'ArrowRight':
                next = enabled[(index + 1) % enabled.length];
                break;
            case 'ArrowLeft':
                next = enabled[(index - 1 + enabled.length) % enabled.length];
                break;
            case 'Home':
                next = enabled[0];
                break;
            case 'End':
                next = enabled.at(-1);
                break;
            default:
                return;
        }

        if (next) {
            event.preventDefault();
            this.select(next);
            const id = this.idPrefix() + '-tab-' + next.value;
            Array.from(this.host.nativeElement.querySelectorAll('button'))
                .find((button) => button.id === id)
                ?.focus();
        }
    }
}
