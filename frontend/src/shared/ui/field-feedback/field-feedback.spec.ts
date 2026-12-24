import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { FieldFeedback } from './field-feedback';

describe('Field feedback', () => {
    it('shows localized errors only after interaction or submission and clears them after correction', () => {
        document.defaultView?.localStorage.removeItem('lab.language');
        const fixture = TestBed.createComponent(FieldFeedback);
        const invalid = signal(true);
        const touched = signal(false);
        const errors = signal<readonly { kind: string }[]>([{ kind: 'required' }]);
        fixture.componentRef.setInput('field', () => ({ invalid, touched, errors }));
        fixture.componentRef.setInput('inputId', 'test');
        fixture.detectChanges();
        const message = (): string =>
            fixture.nativeElement.querySelector('#test-error').textContent.trim();
        expect(message()).toBe('');
        touched.set(true);
        fixture.detectChanges();
        expect(message()).toBe('Required field.');
        for (const [kind, expected] of [
            ['blank', 'Required field.'],
            ['maxLength', 'Value is too long.'],
            ['url', 'Enter a valid HTTP(S) URL.'],
            ['tags', 'Check the number and length of tags.'],
            ['categories', 'Choose at least one category (maximum 30).'],
            ['unknown', 'Check this field.'],
        ] as const) {
            errors.set([{ kind }]);
            fixture.detectChanges();
            expect(message()).toBe(expected);
        }
        touched.set(false);
        fixture.componentRef.setInput('submitted', true);
        fixture.detectChanges();
        expect(message()).toBe('Check this field.');
        invalid.set(false);
        fixture.detectChanges();
        expect(message()).toBe('');
    });
});
