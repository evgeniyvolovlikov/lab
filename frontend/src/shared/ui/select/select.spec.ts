import { TestBed } from '@angular/core/testing';

import { Select } from './select';

describe('Select', () => {
    it('synchronizes the native selection and signal model', () => {
        const fixture = TestBed.createComponent(Select);
        fixture.componentRef.setInput('inputId', 'category');
        fixture.componentRef.setInput('label', 'Category');
        fixture.componentRef.setInput('options', [
            { value: 'finance', label: 'Finance' },
            { value: 'python', label: 'Python' },
        ]);
        fixture.componentRef.setInput('value', 'python');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('select')!;
        expect(root.querySelector('label')?.htmlFor).toBe(field.id);
        expect(field.value).toBe('python');

        field.value = 'finance';
        field.dispatchEvent(new Event('change', { bubbles: true }));
        fixture.detectChanges();
        expect(fixture.componentInstance.value()).toBe('finance');

        fixture.componentInstance.value.set('python');
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(field.value).toBe('python');
        expect(field.disabled).toBe(true);
        fixture.componentRef.setInput('disabled', false);
        fixture.detectChanges();
        const touched = vi.fn();
        fixture.componentInstance.touch.subscribe(touched);
        fixture.componentInstance.focus();
        field.dispatchEvent(new Event('blur'));
        expect(touched).toHaveBeenCalledOnce();
    });
});
