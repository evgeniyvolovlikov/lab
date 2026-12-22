import { TestBed } from '@angular/core/testing';

import { Icon } from './icon';

describe('Icon', () => {
    it('sets the named SVG mask and size and stays decorative', () => {
        const fixture = TestBed.createComponent(Icon);
        fixture.componentRef.setInput('name', 'settings');
        fixture.componentRef.setInput('size', 20);
        fixture.detectChanges();

        const element = fixture.nativeElement as HTMLElement;
        expect(element.style.maskImage).toContain('icons/settings.svg');
        expect(element.style.getPropertyValue('--icon-size')).toBe('20px');
        expect(element.getAttribute('aria-hidden')).toBe('true');

        fixture.componentRef.setInput('name', 'moon');
        fixture.detectChanges();

        expect(element.style.maskImage).toContain('icons/moon.svg');
    });
});
