import { TestBed } from '@angular/core/testing';

import { Dialog } from './dialog';

describe('Dialog', () => {
    it('opens a native modal and updates its model on cancellation', () => {
        const fixture = TestBed.createComponent(Dialog);
        fixture.componentRef.setInput('titleId', 'confirm-title');
        fixture.componentRef.setInput('title', 'Confirm action');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const element = root.querySelector('dialog')!;
        // jsdom does not implement the native modal top layer.
        element.showModal = vi.fn(() => {
            element.open = true;
        });
        element.close = vi.fn(() => {
            element.open = false;
        });
        fixture.componentRef.setInput('open', true);
        fixture.detectChanges();
        expect(element.showModal).toHaveBeenCalledOnce();
        expect(element.getAttribute('aria-labelledby')).toBe('confirm-title');

        element.dispatchEvent(new Event('cancel', { cancelable: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.open()).toBe(false);
        expect(element.close).toHaveBeenCalledOnce();

        fixture.componentInstance.open.set(true);
        fixture.detectChanges();
        element.open = false;
        element.dispatchEvent(new Event('close'));
        expect(fixture.componentInstance.open()).toBe(false);
    });
    it('blocks dismissal while pending and exposes a labeled close button', () => {
        const fixture = TestBed.createComponent(Dialog);
        fixture.componentRef.setInput('titleId', 'title');
        fixture.componentRef.setInput('title', 'Lists');
        fixture.componentRef.setInput('closeLabel', 'Close');
        fixture.detectChanges();
        const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
        dialog.showModal = vi.fn(() => {
            dialog.open = true;
        });
        dialog.close = vi.fn(() => {
            dialog.open = false;
        });
        fixture.componentRef.setInput('open', true);
        fixture.componentRef.setInput('dismissible', false);
        fixture.detectChanges();
        const close = dialog.querySelector<HTMLButtonElement>('button[aria-label="Close"]')!;
        expect(close.disabled).toBe(true);
        dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.open()).toBe(true);
        fixture.componentRef.setInput('dismissible', true);
        fixture.detectChanges();
        close.click();
        fixture.detectChanges();
        expect(dialog.open).toBe(false);
    });
});
