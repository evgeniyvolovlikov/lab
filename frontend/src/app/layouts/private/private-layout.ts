import { DOCUMENT } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Header } from '@widgets/header';
import { Sidebar } from '@widgets/sidebar';

import { LanguageService } from '@shared/lib/i18n';

@Component({
    selector: 'app-private-layout',
    imports: [Header, Sidebar, RouterOutlet],
    templateUrl: './private-layout.html',
    styleUrl: './private-layout.scss',
    host: {
        '[class.sidebar-expanded]': 'sidebarExpanded()',
        '(keydown.escape)': 'closeMobileSidebar()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivateLayout {
    // Keep this media query aligned with the tablet breakpoint in styles/mixins/_media.scss.
    private readonly media = inject(DOCUMENT).defaultView?.matchMedia?.('(width < 768px)');
    protected readonly mobile = signal(this.media?.matches ?? false);
    protected readonly i18n = inject(LanguageService);
    private readonly header = viewChild.required(Header);
    private readonly desktopExpanded = signal(true);
    private readonly mobileExpanded = signal(false);

    protected readonly sidebarExpanded = computed(() =>
        this.mobile() ? this.mobileExpanded() : this.desktopExpanded(),
    );

    protected readonly sidebarCompact = computed(() => !this.mobile() && !this.desktopExpanded());

    constructor() {
        const media = this.media;
        if (media) {
            const onChange = (event: MediaQueryListEvent): void => {
                this.mobile.set(event.matches);
                this.mobileExpanded.set(false);
            };

            media.addEventListener('change', onChange);
            inject(DestroyRef).onDestroy(() => media.removeEventListener('change', onChange));
        }
    }

    protected closeMobileSidebar(): void {
        if (!this.mobile() || !this.mobileExpanded()) return;
        this.mobileExpanded.set(false);
        this.header().focusSidebarToggle();
    }

    protected toggleSidebar(): void {
        if (this.mobile()) {
            this.mobileExpanded.update((expanded) => !expanded);
        } else {
            this.desktopExpanded.update((expanded) => !expanded);
        }
    }
}
