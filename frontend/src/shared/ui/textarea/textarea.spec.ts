import { TestBed } from '@angular/core/testing';

import { Textarea } from './textarea';

describe('Textarea', () => {
    it('synchronizes text, label and native control attributes', () => {
        const fixture = TestBed.createComponent(Textarea);
        fixture.componentRef.setInput('inputId', 'content');
        fixture.componentRef.setInput('label', 'Content');
        fixture.componentRef.setInput('value', 'Initial');
        fixture.componentRef.setInput('rows', 8);
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('textarea')!;
        expect(root.querySelector('label')?.htmlFor).toBe(field.id);
        expect(field.value).toBe('Initial');
        expect(field.rows).toBe(8);

        field.value = 'Updated';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('Updated');

        fixture.componentRef.setInput('readonly', true);
        fixture.detectChanges();
        expect(field.readOnly).toBe(true);
        fixture.componentInstance.focus();
        const touched = vi.fn();
        fixture.componentInstance.touch.subscribe(touched);
        field.dispatchEvent(new Event('blur'));
        expect(touched).toHaveBeenCalledOnce();
    });
});
