import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { PostFilters, PostPage, PostSummary } from '@entities/post';

import { Blog } from './blog';

const post: PostSummary = {
    id: '1',
    type: 'note',
    title: 'Python notes',
    excerpt: 'Example',
    category: { id: 'python', title: 'Python' },
    tags: ['Python'],
    status: 'draft',
    updatedAt: '2026-12-23T10:00:00Z',
};
const filters: PostFilters = { categories: [post.category], tags: ['Python'] };
const page: PostPage = { items: [post], total: 8, page: 1, pageSize: 6 };

describe('Blog page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;

    beforeEach(async () => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([{ path: 'blog', component: Blog }]),
                provideHttpClient(),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create('/blog');
        await harness.fixture.whenStable();
    });

    afterEach(() => {
        http.verify({ ignoreCancelled: true });
    });

    async function render(): Promise<void> {
        await harness.fixture.whenStable();
        harness.detectChanges();
    }

    function expectList(): ReturnType<HttpTestingController['expectOne']> {
        return http.expectOne((request) => request.url === '/api/posts');
    }

    function field(id: string): HTMLInputElement {
        return harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
    }

    function button(text: string): HTMLButtonElement {
        return [...harness.routeNativeElement!.querySelectorAll('button')].find(
            (element) => element.textContent?.trim() === text,
        )!;
    }

    function choose(id: string, value: string): void {
        const select = harness.routeNativeElement!.querySelector<HTMLSelectElement>('#' + id)!;
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    it('loads the page and supports deep-linked pagination, tabs, filters and reset', async () => {
        expect(harness.routeNativeElement?.textContent).toContain('Loading materials');
        http.expectOne('/api/posts/filters').flush(filters);
        expectList().flush(page);
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Python notes');
        expect(harness.routeNativeElement?.querySelector('time')?.textContent).toContain(
            '2026-12-23',
        );
        button('Next').click();
        await render();
        let request = expectList();
        expect(request.request.params.get('page')).toBe('2');
        request.flush({ ...page, page: 2 });
        await render();
        expect(TestBed.inject(Router).url).toContain('page=2');

        button('Drafts').click();
        await render();
        request = expectList();
        expect(request.request.params.get('status')).toBe('draft');
        expect(request.request.params.get('page')).toBe('1');
        request.flush(page);
        await render();

        choose('blog-type', 'note');
        await render();
        request = expectList();
        expect(request.request.params.get('type')).toBe('note');
        expect(request.request.params.get('page')).toBe('1');
        request.flush(page);
        await render();

        choose('blog-category', 'python');
        await render();
        request = expectList();
        expect(request.request.params.get('category')).toBe('python');
        request.flush(page);
        await render();

        choose('blog-tag', 'Python');
        await render();
        request = expectList();
        expect(request.request.params.get('tag')).toBe('Python');
        request.flush(page);
        await render();

        choose('blog-sort', 'title');
        await render();
        request = expectList();
        expect(request.request.params.get('sort')).toBe('title');
        request.flush(page);
        await render();

        field('blog-search').value = ' no results ';
        field('blog-search').dispatchEvent(new Event('input', { bubbles: true }));
        harness
            .routeNativeElement!.querySelector('form')!
            .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await render();
        request = expectList();
        expect(request.request.params.get('q')).toBe('no results');
        request.flush({ ...page, items: [], total: 0 });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('No materials found.');

        button('Reset filters').click();
        await render();
        expect(TestBed.inject(Router).url).toBe('/blog');
        expectList().flush(page);
        await render();
        expect(field('blog-search').value).toBe('');
        expect(field('blog-type').value).toBe('all');
    });

    it('pins and unpins through the API and reloads the list only after success', async () => {
        http.expectOne('/api/posts/filters').flush(filters);
        expectList().flush(page);
        await render();
        const pinButton = (): HTMLButtonElement =>
            harness.routeNativeElement!.querySelector<HTMLButtonElement>(
                'app-pin-material button',
            )!;
        expect(pinButton().getAttribute('aria-pressed')).toBe('false');
        pinButton().click();
        await render();
        const request = http.expectOne('/api/posts/1/pin');
        expect(request.request.method).toBe('PATCH');
        expect(request.request.body).toEqual({ pinned: true });
        expect(pinButton().disabled).toBe(true);
        request.flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not change the pin');
        expect(pinButton().getAttribute('aria-pressed')).toBe('false');
        pinButton().click();
        await render();
        const pinned = { ...post, pinnedAt: '2026-12-25T10:00:00Z' };
        http.expectOne('/api/posts/1/pin').flush(pinned);
        await render();
        expectList().flush({ ...page, items: [pinned] });
        await render();
        expect(pinButton().getAttribute('aria-pressed')).toBe('true');
        expect(harness.routeNativeElement?.textContent).toContain('Pinned materials');
        pinButton().click();
        await render();
        const unpin = http.expectOne('/api/posts/1/pin');
        expect(unpin.request.body).toEqual({ pinned: false });
        unpin.flush({ ...post, pinnedAt: null });
        await render();
        expectList().flush(page);
        await render();
        expect(pinButton().getAttribute('aria-pressed')).toBe('false');
    });

    it('recovers from independent list and metadata failures', async () => {
        http.expectOne('/api/posts/filters').flush({}, { status: 503, statusText: 'Unavailable' });
        expectList().flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not load materials');
        expect(harness.routeNativeElement?.textContent).toContain('Could not load filter options');

        for (const retry of harness.routeNativeElement!.querySelectorAll('button')) {
            if (retry.textContent?.trim() === 'Retry') retry.click();
        }
        await render();
        http.expectOne('/api/posts/filters').flush(filters);
        expectList().flush(page);
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Python notes');
    });

    it('cancels stale requests and restores URL-backed filters', async () => {
        http.expectOne('/api/posts/filters').flush(filters);
        const old = expectList();
        await harness.navigateByUrl('/blog?status=archived&type=note&category=unknown&q=test');
        await render();
        expect(old.cancelled).toBe(true);
        const next = expectList();
        expect(next.request.params.get('status')).toBe('archived');
        expect(next.request.params.get('type')).toBe('note');
        expect(next.request.params.get('category')).toBe('unknown');
        next.flush({ ...page, items: [], total: 0 });
        await render();
        expect(field('blog-search').value).toBe('test');
        expect(
            harness.routeNativeElement
                ?.querySelector('[role="tab"][aria-selected="true"]')
                ?.textContent?.trim(),
        ).toBe('Archive');
    });
});
