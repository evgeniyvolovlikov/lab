import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { type PostDetail, type PostWrite } from '@entities/post';

import { apiErrorInterceptor } from '@shared/api';

import { PostCompose } from './post-compose';

@Component({ selector: 'app-test-destination', template: '' })
class Destination {}

const category = { id: 'python', title: 'Python' };
const material: PostDetail = {
    id: 'abc',
    title: 'Existing material',
    excerpt: 'Example',
    content: '# Test',
    type: 'note',
    category,
    tags: ['Python'],
    status: 'draft',
    updatedAt: '2026-12-23T00:00:00Z',
};

describe('Post compose page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;

    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: 'blog/new',
                        component: PostCompose,
                        canDeactivate: [(page: PostCompose) => page.canLeave()],
                    },
                    {
                        path: 'blog/:id/edit',
                        component: PostCompose,
                        canDeactivate: [(page: PostCompose) => page.canLeave()],
                    },
                    { path: 'blog/:id', component: Destination },
                    { path: 'blog', component: Destination },
                ]),
                provideHttpClient(withInterceptors([apiErrorInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
    });

    afterEach(() => http.verify({ ignoreCancelled: true }));

    async function render(): Promise<void> {
        await harness.fixture.whenStable();
        harness.detectChanges();
    }

    async function open(path: string): Promise<void> {
        harness = await RouterTestingHarness.create(path);
        await render();
        http.expectOne('/api/posts/filters').flush({ categories: [category], tags: [] });
        if (path.includes('/edit')) http.expectOne('/api/posts/abc').flush(material);
        await render();
    }

    function fill(id: string, value: string): void {
        const element = harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
        element.value = value;
        element.dispatchEvent(
            new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
        );
        harness.detectChanges();
    }

    function submit(): void {
        harness
            .routeNativeElement!.querySelector('form')!
            .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        harness.detectChanges();
    }

    it('validates required fields and creates a draft with normalized tags', async () => {
        await open('/blog/new?type=note');
        submit();
        expect(harness.routeNativeElement?.textContent).toContain('Required fields');
        http.expectNone('/api/posts');
        expect(
            harness.routeNativeElement?.querySelector('#post-title-error')?.textContent?.trim(),
        ).toBe('Required field.');
        expect(
            harness.routeNativeElement
                ?.querySelector('#post-title')
                ?.closest('app-field-feedback')
                ?.getAttribute('data-field-invalid'),
        ).toBe('true');
        expect(
            harness.routeNativeElement?.querySelector('app-breadcrumbs a')?.getAttribute('href'),
        ).toBe('/blog?type=note');
        fill('post-title', ' New title ');
        expect(
            harness.routeNativeElement?.querySelector('#post-title-error')?.textContent?.trim(),
        ).toBe('');
        fill('post-excerpt', 'Summary');
        fill('post-category', 'python');
        fill('post-tags', 'Python, Python, Notes');
        fill('post-content', '# New');
        submit();
        const request = http.expectOne('/api/posts');
        expect(request.request.method).toBe('POST');
        expect(request.request.body).toEqual({
            title: 'New title',
            excerpt: 'Summary',
            categoryId: 'python',
            type: 'article',
            tags: ['Python', 'Notes'],
            status: 'draft',
            content: '# New',
        } satisfies PostWrite);
        request.flush({ ...material, title: 'New title' });
        await render();
        expect(TestBed.inject(Router).url).toBe('/blog/abc?type=note');
    });

    it('loads the existing device-independent form, preserves edits on error, and retries PATCH', async () => {
        await open('/blog/abc/edit');
        expect(
            harness.routeNativeElement?.querySelector<HTMLInputElement>('#post-title')?.value,
        ).toBe(material.title);
        fill('post-title', 'Changed');
        fill('post-status', 'published');
        submit();
        let request = http.expectOne('/api/posts/abc');
        expect(request.request.method).toBe('PATCH');
        request.flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not save');
        expect(
            harness.routeNativeElement?.querySelector<HTMLInputElement>('#post-title')?.value,
        ).toBe('Changed');
        submit();
        request = http.expectOne('/api/posts/abc');
        expect(request.request.body.status).toBe('published');
        request.flush({ ...material, title: 'Changed', status: 'published' });
        await render();
        expect(TestBed.inject(Router).url).toBe('/blog/abc');
    });

    it('blocks leaving dirty forms and allows explicitly discarding changes', async () => {
        await open('/blog/new');
        fill('post-title', 'Unsaved');
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        await harness.navigateByUrl('/blog');
        expect(TestBed.inject(Router).url).toBe('/blog/new');
        expect(confirm).toHaveBeenCalledOnce();
        confirm.mockReturnValue(true);
        await harness.navigateByUrl('/blog');
        expect(TestBed.inject(Router).url).toBe('/blog');
        confirm.mockRestore();
    });
    it('retries a failed load and shows a missing material separately', async () => {
        harness = await RouterTestingHarness.create('/blog/abc/edit');
        await render();
        const cancelled = http.expectOne('/api/posts/abc');
        http.expectOne('/api/posts/filters').flush({}, { status: 503, statusText: 'Unavailable' });
        expect(cancelled.cancelled).toBe(true);
        await render();
        harness.routeNativeElement!.querySelector<HTMLButtonElement>('button')!.click();
        await render();
        http.expectOne('/api/posts/filters').flush({ categories: [category], tags: [] });
        http.expectOne('/api/posts/abc').flush({}, { status: 404, statusText: 'Not Found' });
        await render();
        expect(harness.routeNativeElement!.querySelector('[role="alert"]')).not.toBeNull();
    });

    it('prevents unloading dirty or pending forms and blocks duplicate saves', async () => {
        await open('/blog/new');
        const clean = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(clean);
        expect(clean.defaultPrevented).toBe(false);
        fill('post-title', 'New title');
        const dirty = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(dirty);
        expect(dirty.defaultPrevented).toBe(true);
        fill('post-excerpt', 'Summary');
        fill('post-category', 'python');
        fill('post-content', 'Content');
        submit();
        submit();
        const request = http.expectOne('/api/posts');
        await harness.navigateByUrl('/blog');
        expect(TestBed.inject(Router).url).toBe('/blog/new');
        request.flush(material);
        await render();
    });
    it('creates a category and selects it without losing the article draft', async () => {
        await open('/blog/new');
        fill('post-title', 'Still here');
        const button = (label: string): HTMLButtonElement =>
            [...harness.routeNativeElement!.querySelectorAll('button')].find(
                (item) => item.textContent?.trim() === label,
            )!;
        button('New category').click();
        harness.detectChanges();
        const categoryForm = harness.routeNativeElement!.querySelector('.classification-form')!;
        categoryForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        harness.detectChanges();
        http.expectNone('/api/posts/categories');
        fill('blog-classification-name', 'Reading');
        categoryForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        harness.detectChanges();
        http.expectOne('/api/posts/categories').flush({}, { status: 409, statusText: 'Conflict' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain(
            'A classification with this name exists',
        );
        categoryForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        http.expectOne('/api/posts/categories').flush({ id: 'reading', title: 'Reading' });
        await render();
        expect(
            harness.routeNativeElement?.querySelector<HTMLSelectElement>('#post-category')?.value,
        ).toBe('reading');
        expect(
            harness.routeNativeElement?.querySelector<HTMLInputElement>('#post-title')?.value,
        ).toBe('Still here');
        button('New category').click();
        harness.detectChanges();
        harness
            .routeNativeElement!.querySelector<HTMLButtonElement>(
                '.classification-form button[type="button"]',
            )!
            .click();
        harness.detectChanges();
        expect(harness.routeNativeElement?.querySelector('.classification-form')).toBeNull();
    });
});
