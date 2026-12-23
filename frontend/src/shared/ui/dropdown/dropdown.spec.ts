import { TestBed } from '@angular/core/testing';

import { Dropdown } from './dropdown';

describe('Dropdown', () => {
    it('opens, selects an action, and closes after escape or an outside click', () => {
        const fixture = TestBed.createComponent(Dropdown);
        fixture.componentRef.setInput('panelId', 'actions');
        fixture.componentRef.setInput('label', 'Actions');
        fixture.componentRef.setInput('items', [
            { value: 'edit', label: 'Edit' },
            { value: 'delete', label: 'Delete', disabled: true },
        ]);
        fixture.detectChanges();

        const selected = vi.fn();
        fixture.componentInstance.selected.subscribe(selected);
        const root = fixture.nativeElement as HTMLElement;
        const trigger = root.querySelector<HTMLButtonElement>('.trigger')!;
        const panel = root.querySelector<HTMLElement>('#actions')!;
        expect(panel.hidden).toBe(true);

        trigger.click();
        fixture.detectChanges();
        expect(panel.hidden).toBe(false);
        expect(trigger.getAttribute('aria-expanded')).toBe('true');

        panel.querySelector<HTMLButtonElement>('button:disabled')?.click();
        expect(selected).not.toHaveBeenCalled();
        panel.querySelector<HTMLButtonElement>('button:not(:disabled)')?.click();
        fixture.detectChanges();
        expect(selected).toHaveBeenCalledWith('edit');
        expect(panel.hidden).toBe(true);

        trigger.click();
        trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        fixture.detectChanges();
        expect(panel.hidden).toBe(true);

        trigger.click();
        trigger.dispatchEvent(
            new FocusEvent('focusout', {
                bubbles: true,
                relatedTarget: panel.querySelector('button'),
            }),
        );
        fixture.detectChanges();
        expect(panel.hidden).toBe(false);
        trigger.dispatchEvent(
            new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }),
        );
        fixture.detectChanges();
        expect(panel.hidden).toBe(true);
        trigger.click();
        document.body.click();
        fixture.detectChanges();
        expect(panel.hidden).toBe(true);
    });
});
