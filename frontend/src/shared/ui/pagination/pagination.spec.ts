import { TestBed } from '@angular/core/testing';

import { Pagination } from './pagination';

describe('Pagination', () => {
    it('uses one-based pages and disables unavailable navigation', () => {
        const fixture = TestBed.createComponent(Pagination);
        fixture.componentRef.setInput('total', 21);
        fixture.componentRef.setInput('pageSize', 10);
        fixture.componentRef.setInput('ariaLabel', 'Pages');
        fixture.componentRef.setInput('previousLabel', 'Previous');
        fixture.componentRef.setInput('nextLabel', 'Next');
        fixture.detectChanges();

        const root = fixture.nativeElement as HTMLElement;
        const previous = root.querySelector<HTMLButtonElement>('button:first-child')!;
        const next = root.querySelector<HTMLButtonElement>('button:last-child')!;
        expect(previous.disabled).toBe(true);
        expect(root.querySelector('span')?.textContent).toBe('1 / 3');

        next.click();
        fixture.detectChanges();
        next.click();
        fixture.detectChanges();
        expect(fixture.componentInstance.page()).toBe(3);
        expect(next.disabled).toBe(true);

        fixture.componentRef.setInput('total', 0);
        fixture.detectChanges();
        expect(previous.disabled).toBe(true);
        expect(next.disabled).toBe(true);
        expect(root.querySelector('span')?.textContent).toBe('1 / 1');
    });
});
