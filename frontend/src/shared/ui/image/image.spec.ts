import { TestBed } from '@angular/core/testing';

import { Image } from './image';

describe('Image', () => {
    it('supports a placeholder, external sizing and a rounded frame', () => {
        const fixture = TestBed.createComponent(Image);
        fixture.componentRef.setInput('size', 80);
        fixture.componentRef.setInput('rounded', true);
        fixture.detectChanges();

        const element = fixture.nativeElement as HTMLElement;
        expect(element.querySelector('img')).toBeNull();
        expect(element.style.getPropertyValue('--image-size')).toBe('80px');
        expect(element.classList.contains('rounded')).toBe(true);
    });

    it('renders an image using the supplied URL, alternative text and dimensions', () => {
        const fixture = TestBed.createComponent(Image);
        fixture.componentRef.setInput('src', 'icons/user.svg');
        fixture.componentRef.setInput('alt', 'Profile photograph');
        fixture.componentRef.setInput('size', 128);
        fixture.detectChanges();

        const element = fixture.nativeElement as HTMLElement;
        const image = element.querySelector('img');
        expect(image?.getAttribute('src')).toBe('icons/user.svg');
        expect(image?.alt).toBe('Profile photograph');
        expect(image?.width).toBe(128);
        expect(image?.height).toBe(128);
    });
});
