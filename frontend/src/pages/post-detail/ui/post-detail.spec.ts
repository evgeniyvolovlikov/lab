import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { PostDetail as Material } from '@entities/post';

import { apiErrorInterceptor } from '@shared/api';

import { PostDetail } from './post-detail';

const material: Material = {
    id: '2',
    title: 'Binary search',
    type: 'tutorial',
    excerpt: 'Search',
    category: { id: 'algorithms', title: 'Algorithms' },
    tags: ['Python'],
    status: 'published',
    updatedAt: '2026-12-22T10:00:00Z',
    content: '# Example\n\n**Result**',
};

describe('Post detail page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;

    beforeEach(async () => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([{ path: 'blog/:id', component: PostDetail }]),
                provideHttpClient(withInterceptors([apiErrorInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
        harness = await RouterTestingHarness.create('/blog/2?type=tutorial');
        await harness.fixture.whenStable();
    });

    afterEach(() => http.verify({ ignoreCancelled: true }));

    async function render(): Promise<void> {
        await harness.fixture.whenStable();
        harness.detectChanges();
    }

    it('renders loading, metadata and content, preserving the list filter in the back link', async () => {
        expect(harness.routeNativeElement?.textContent).toContain('Loading material');
        http.expectOne('/api/posts/2').flush(material);
        await render();
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(material.title);
        expect(harness.routeNativeElement?.querySelector('strong')?.textContent).toBe('Result');
        expect(harness.routeNativeElement?.querySelector('a')?.getAttribute('href')).toBe(
            '/blog?type=tutorial',
        );
    });

    it('handles server errors, retries and distinguishes a missing material', async () => {
        http.expectOne('/api/posts/2').flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not load material');
        harness.routeNativeElement?.querySelector('button')?.click();
        await render();
        http.expectOne('/api/posts/2').flush({}, { status: 404, statusText: 'Not Found' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Material not found');
    });

    it('cancels a stale detail request when the ID changes', async () => {
        const old = http.expectOne('/api/posts/2');
        await harness.navigateByUrl('/blog/3');
        await render();
        expect(old.cancelled).toBe(true);
        http.expectOne('/api/posts/3').flush({ ...material, id: '3', title: 'Another material' });
        await render();
        expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toBe(
            'Another material',
        );
    });
    it('never sends requests for reserved or path-like identifiers', async () => {
        http.expectOne('/api/posts/2').flush(material);
        for (const id of ['filters', 'new', '%2Fapi%2Fhealth']) {
            await harness.navigateByUrl('/blog/' + id);
            await render();
            http.expectNone(() => true);
            expect(harness.routeNativeElement?.textContent).toContain('Could not load material');
        }
    });
});
