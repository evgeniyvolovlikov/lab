import { TestBed } from '@angular/core/testing';

import { Badge } from './badge';

describe('Badge', () => {
    it('uses outline by default and supports a filled variant', () => {
        const fixture = TestBed.createComponent(Badge);
        fixture.detectChanges();
        const host = fixture.nativeElement as HTMLElement;
        expect(host.classList.contains('filled')).toBe(false);
        fixture.componentRef.setInput('variant', 'filled');
        fixture.detectChanges();
        expect(host.classList.contains('filled')).toBe(true);
    });
});
