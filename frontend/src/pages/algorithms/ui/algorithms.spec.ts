import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { AlgorithmCatalog } from '@entities/algorithm-catalog';

import { apiErrorInterceptor } from '@shared/api';

import { Algorithms } from './algorithms';

const category = {
    id: 'trie',
    name: 'Trie',
    description: 'Prefix tree',
    createdAt: '2026-12-23',
    updatedAt: '2026-12-23',
    topicCount: 1,
    problemCount: 1,
};
const catalog: AlgorithmCatalog = {
    categories: [category],
    topics: [
        {
            id: 'topic',
            title: 'Prefix search',
            summary: 'Search strings',
            type: 'algorithm',
            categoryIds: ['trie'],
            status: 'published',
        },
    ],
    problems: [
        {
            id: 'problem',
            title: 'Implement trie',
            difficulty: 'easy',
            categoryIds: ['trie'],
            topicIds: ['topic'],
            status: 'solved',
        },
    ],
    solvedCount: 1,
};
const path = '/api/algorithms/catalog';

describe('Algorithms catalog page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;

    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'algorithms', component: Algorithms },
                    { path: 'algorithms/categories/:id', component: Algorithms },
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

    async function open(url: string): Promise<void> {
        harness = await RouterTestingHarness.create(url);
        await render();
        http.expectOne(path).flush(catalog);
        await render();
    }

    function click(label: string): void {
        [...harness.routeNativeElement!.querySelectorAll('button')]
            .find((button) => button.textContent?.trim() === label)!
            .click();
        harness.detectChanges();
    }

    function fill(id: string, value: string): void {
        const field = harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
        field.value = value;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        harness.detectChanges();
    }

    function submit(): void {
        harness
            .routeNativeElement!.querySelector('form')!
            .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        harness.detectChanges();
    }

    async function flushCatalog(value = catalog): Promise<void> {
        await render();
        const requests = http.match(path).filter((request) => !request.cancelled);
        expect(requests.length).toBeGreaterThan(0);
        requests.forEach((request) => request.flush(value));
        await render();
    }

    it('searches and filters the catalog', async () => {
        await open('/algorithms');
        expect(harness.routeNativeElement?.textContent).toContain('Trie');
        fill('catalog-search', 'unknown');
        expect(harness.routeNativeElement?.textContent).toContain('No materials found');
        fill('catalog-search', '');
        click('Algorithms');
        expect(harness.routeNativeElement?.textContent).toContain('Prefix search');
        click('Data Structures');
        expect(harness.routeNativeElement?.textContent).not.toContain('Prefix search');
        click('Problems');
        expect(harness.routeNativeElement?.textContent).toContain('Implement trie');
    });

    it('creates a category, preserves an invalid draft and handles duplicate names', async () => {
        await open('/algorithms');
        click('New category');
        submit();
        http.expectNone('/api/algorithms/categories');
        fill('category-name', ' ');
        submit();
        http.expectNone('/api/algorithms/categories');
        fill('category-name', 'Trie');
        submit();
        http.expectOne('/api/algorithms/categories').flush(
            {},
            { status: 409, statusText: 'Conflict' },
        );
        await render();
        expect(harness.routeNativeElement?.textContent).toContain(
            'A category with this name exists',
        );
        fill('category-name', 'New');
        submit();
        const request = http.expectOne('/api/algorithms/categories');
        expect(request.request.body).toEqual({ name: 'New', description: '' });
        request.flush({ ...category, id: 'new-category', name: 'New' });
        await flushCatalog({
            ...catalog,
            categories: [{ ...category, id: 'new-category', name: 'New' }],
        });
        expect(TestBed.inject(Router).url).toBe('/algorithms/categories/new-category');
    });

    it('renames a category and handles conflicts when deleting', async () => {
        await open('/algorithms/categories/trie');
        expect(harness.routeNativeElement?.textContent).toContain('Implement trie');
        click('Edit category');
        fill('category-name', 'Prefix Trees');
        submit();
        http.expectOne('/api/algorithms/categories/trie').flush({
            ...category,
            name: 'Prefix Trees',
        });
        await flushCatalog({ ...catalog, categories: [{ ...category, name: 'Prefix Trees' }] });
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        click('Delete category');
        http.expectNone('/api/algorithms/categories/trie');
        confirm.mockReturnValue(true);
        click('Delete category');
        http.expectOne('/api/algorithms/categories/trie').flush(
            {},
            { status: 409, statusText: 'Conflict' },
        );
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Move linked materials');
        click('Delete category');
        http.expectOne('/api/algorithms/categories/trie').flush(null, {
            status: 204,
            statusText: 'No Content',
        });
        await flushCatalog();
        expect(TestBed.inject(Router).url).toBe('/algorithms');
        confirm.mockRestore();
    });

    it('retries failed load and shows missing category', async () => {
        harness = await RouterTestingHarness.create('/algorithms/categories/missing');
        await render();
        http.expectOne(path).flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        click('Retry');
        await flushCatalog();
        expect(harness.routeNativeElement?.textContent).toContain('Category not found');
    });
});
