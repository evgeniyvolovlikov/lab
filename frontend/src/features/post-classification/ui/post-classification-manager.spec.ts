import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { apiErrorInterceptor } from '@shared/api';

import { PostClassificationManager } from './post-classification-manager';

describe('Post classification manager', () => {
    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(withInterceptors([apiErrorInterceptor])),
                provideHttpClientTesting(),
            ],
        });
    });
    afterEach(() => TestBed.inject(HttpTestingController).verify());

    it('renames and deletes classifications, keeps error feedback and guards confirmation', async () => {
        const fixture = TestBed.createComponent(PostClassificationManager);
        fixture.componentRef.setInput('filters', {
            categories: [{ id: 'reading', title: 'Reading' }],
            types: [{ id: 'custom', title: 'Diary' }],
            tags: ['Notes'],
            tagDefinitions: [{ id: 'tag-1', title: 'Notes' }],
        });
        fixture.detectChanges();
        const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
        dialog.showModal = vi.fn(() => {
            dialog.open = true;
        });
        dialog.close = vi.fn(() => {
            dialog.open = false;
        });
        const http = TestBed.inject(HttpTestingController);
        const click = (name: string): void => {
            const buttons = [
                ...fixture.nativeElement.querySelectorAll('button'),
            ] as HTMLButtonElement[];
            buttons
                .find(
                    (button) =>
                        (button.getAttribute('aria-label') ?? button.textContent?.trim()) === name,
                )!
                .click();
            fixture.detectChanges();
        };
        click('Manage lists');
        expect(dialog.open).toBe(true);
        const search = dialog.querySelector<HTMLInputElement>('input[type=search]')!;
        search.value = 'missing';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        expect(dialog.textContent).toContain('Nothing found.');
        search.value = 'dia';
        search.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        click('Edit: Diary');
        const field = fixture.nativeElement.querySelector(
            '#blog-classification-name',
        ) as HTMLInputElement;
        expect(field.value).toBe('Diary');
        field.value = 'Reading diary';
        field.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        click('Save');
        http.expectOne({ method: 'PATCH', url: '/api/posts/types/custom' }).flush({
            id: 'custom',
            title: 'Reading diary',
        });
        await fixture.whenStable();
        fixture.detectChanges();
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        click('Categories');
        expect(dialog.querySelector<HTMLInputElement>('input[type=search]')?.value).toBe('');
        click('Delete: Reading');
        http.expectNone('/api/posts/categories/reading');
        confirm.mockReturnValue(true);
        click('Delete: Reading');
        http.expectOne({ method: 'DELETE', url: '/api/posts/categories/reading' }).flush(
            {},
            { status: 409, statusText: 'Conflict' },
        );
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('This classification is used');
        click('Tags');
        click('Delete: Notes');
        http.expectOne({ method: 'DELETE', url: '/api/posts/tags/tag-1' }).flush(null, {
            status: 204,
            statusText: 'No Content',
        });
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
        click('New tag');
        const tagInput = fixture.nativeElement.querySelector(
            '#blog-classification-name',
        ) as HTMLInputElement;
        tagInput.value = 'a,b';
        tagInput.dispatchEvent(new Event('input', { bubbles: true }));
        fixture.detectChanges();
        fixture.nativeElement.querySelector('button[type="submit"]').click();
        fixture.detectChanges();
        expect(fixture.nativeElement.textContent).toContain('Enter a valid name');
        http.expectNone('/api/posts/tags');
        click('Close');
        expect(dialog.open).toBe(false);
        click('Manage lists');
        expect(dialog.querySelector('[aria-selected="true"]')?.textContent?.trim()).toBe('Types');
        confirm.mockRestore();
    });
});
