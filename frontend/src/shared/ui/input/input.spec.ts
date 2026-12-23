import { TestBed } from '@angular/core/testing';

import { Input } from './input';

describe('Input', () => {
    it('connects the visible label and preserves native input attributes', () => {
        const fixture = TestBed.createComponent(Input);
        fixture.componentRef.setInput('inputId', 'password');
        fixture.componentRef.setInput('label', 'Password');
        fixture.componentRef.setInput('name', 'password');
        fixture.componentRef.setInput('type', 'password');
        fixture.componentRef.setInput('autocomplete', 'current-password');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const field = root.querySelector('input');
        expect(root.querySelector('label')?.htmlFor).toBe('password');
        expect(root.querySelector('label')?.textContent?.trim()).toBe('Password');
        expect(field?.id).toBe('password');
        expect(field?.name).toBe('password');
        expect(field?.type).toBe('password');
        expect(field?.autocomplete).toBe('current-password');
        expect(field?.disabled).toBe(false);

        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(field?.disabled).toBe(true);
    });
});
