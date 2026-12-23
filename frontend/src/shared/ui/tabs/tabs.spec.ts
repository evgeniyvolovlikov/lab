import { TestBed } from '@angular/core/testing';

import { Tabs } from './tabs';

describe('Tabs', () => {
    it('selects enabled tabs and supports keyboard navigation with wraparound', () => {
        const fixture = TestBed.createComponent(Tabs);
        fixture.componentRef.setInput('items', [
            { value: 'all', label: 'All' },
            { value: 'disabled', label: 'Unavailable', disabled: true },
            { value: 'archived', label: 'Archived' },
        ]);
        fixture.componentRef.setInput('value', 'all');
        fixture.componentRef.setInput('idPrefix', 'posts');
        fixture.componentRef.setInput('ariaLabel', 'Status');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const first = root.querySelector<HTMLButtonElement>('#posts-tab-all')!;
        const last = root.querySelector<HTMLButtonElement>('#posts-tab-archived')!;
        expect(first.getAttribute('aria-controls')).toBe('posts-panel-all');
        expect(first.getAttribute('aria-selected')).toBe('true');

        first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('archived');
        expect(last.tabIndex).toBe(0);
        expect(first.tabIndex).toBe(-1);

        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('all');
        last.click();
        fixture.detectChanges();
        expect(last.getAttribute('aria-selected')).toBe('true');
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('all');
        first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
        expect(fixture.componentInstance.value()).toBe('archived');
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        first.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        expect(fixture.componentInstance.value()).toBe('archived');
        last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
        expect(fixture.componentInstance.value()).toBe('archived');
    });
});
