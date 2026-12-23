import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { AlgorithmCatalog, Topic } from '@entities/algorithm-catalog';

import { apiErrorInterceptor } from '@shared/api';

import { AlgorithmTopic } from './algorithm-topic';

const topic: Topic = {
    id: 'search',
    title: 'Search',
    type: 'algorithm',
    status: 'published',
    categoryIds: ['arrays'],
    summary: 'Overview',
    theory: '## Theory',
    implementation: 'print(1)',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    createdAt: '2026-12-24',
    updatedAt: '2026-12-24',
};
const catalog: AlgorithmCatalog = {
    categories: [
        {
            id: 'arrays',
            name: 'Arrays',
            description: '',
            createdAt: topic.createdAt,
            updatedAt: topic.updatedAt,
            topicCount: 1,
            problemCount: 1,
        },
    ],
    topics: [topic],
    problems: [
        {
            id: 'find',
            title: 'Find target',
            topicIds: ['search'],
            categoryIds: ['arrays'],
            difficulty: 'easy',
            status: 'draft',
        },
    ],
    solvedCount: 0,
};
const base = '/api/algorithms';

describe('Algorithm topic page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;
    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: 'algorithms/topics/new',
                        component: AlgorithmTopic,
                        data: { mode: 'edit' },
                    },
                    {
                        path: 'algorithms/topics/:id/edit',
                        component: AlgorithmTopic,
                        data: { mode: 'edit' },
                    },
                    {
                        path: 'algorithms/topics/:id',
                        component: AlgorithmTopic,
                        data: { mode: 'view' },
                    },
                    { path: 'algorithms', component: AlgorithmTopic, data: { mode: 'edit' } },
                ]),
                provideHttpClient(withInterceptors([apiErrorInterceptor])),
                provideHttpClientTesting(),
            ],
        });
        http = TestBed.inject(HttpTestingController);
    });
    afterEach(() => {
        http.verify({ ignoreCancelled: true });
        vi.restoreAllMocks();
    });
    async function render(): Promise<void> {
        await harness.fixture.whenStable();
        harness.detectChanges();
    }
    async function open(path: string, detail = true): Promise<void> {
        harness = await RouterTestingHarness.create(path);
        await render();
        http.expectOne(base + '/catalog').flush(catalog);
        if (detail) http.expectOne(base + '/topics/search').flush(topic);
        await render();
    }
    function click(label: string): void {
        [...harness.routeNativeElement!.querySelectorAll('button')]
            .find((button) => button.textContent?.trim() === label)!
            .click();
        harness.detectChanges();
    }
    function fill(id: string, value: string): void {
        const input = harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
        input.value = value;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        harness.detectChanges();
    }
    function submit(): void {
        harness
            .routeNativeElement!.querySelector('form')!
            .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        harness.detectChanges();
    }
    it('shows theory, complexity, code and linked problems, archives and restores', async () => {
        await open('/algorithms/topics/search');
        expect(harness.routeNativeElement!.textContent).toContain('Find target');
        expect(harness.routeNativeElement!.textContent).toContain('print(1)');
        click('Archive topic');
        const request = http.expectOne(base + '/topics/search/status');
        expect(request.request.body).toEqual({ status: 'archived' });
        request.flush({ ...topic, status: 'archived' });
        await render();
        http.expectOne(base + '/catalog').flush(catalog);
        http.expectOne(base + '/topics/search').flush({ ...topic, status: 'archived' });
        await render();
        click('Restore as draft');
        http.expectOne(base + '/topics/search/status').flush(
            {},
            { status: 503, statusText: 'Unavailable' },
        );
        await render();
    });
    it('validates drafts, preselects category and handles failed save', async () => {
        await open('/algorithms/topics/new?category=arrays', false);
        expect(
            harness.routeNativeElement!.querySelector<HTMLInputElement>('input[type=checkbox]')!
                .checked,
        ).toBe(true);
        submit();
        expect(harness.routeNativeElement!.querySelector('[role=alert]')).not.toBeNull();
        fill('topic-title', 'New topic');
        submit();
        const req = http.expectOne(base + '/topics');
        expect(req.request.method).toBe('POST');
        expect(req.request.body).toMatchObject({
            title: 'New topic',
            categoryIds: ['arrays'],
            status: 'draft',
        });
        req.flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        expect(harness.routeNativeElement!.querySelector('[role=alert]')).not.toBeNull();
    });
    it('protects linked problems and cancels deletion', async () => {
        await open('/algorithms/topics/search');
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        click('Delete topic');
        http.expectNone(base + '/topics/search');
        confirm.mockReturnValue(true);
        click('Delete topic');
        http.expectOne(base + '/topics/search').flush({}, { status: 409, statusText: 'Conflict' });
        await render();
        expect(harness.routeNativeElement!.querySelector('[role=alert]')).not.toBeNull();
    });
    it('retries failed load and handles missing detail', async () => {
        harness = await RouterTestingHarness.create('/algorithms/topics/search');
        await render();
        http.expectOne(base + '/catalog').flush({}, { status: 503, statusText: 'Unavailable' });
        await render();
        click('Retry');
        await render();
        http.expectOne(base + '/catalog').flush(catalog);
        // The initial detail request was cancelled by forkJoin.
        http.match(base + '/topics/search')
            .find((req) => !req.cancelled)!
            .flush({}, { status: 404, statusText: 'Not found' });
        await render();
        expect(harness.routeNativeElement!.textContent).toContain('Topic not found');
    });

    it('edits a topic, protects unsaved changes and sends updated fields', async () => {
        await open('/algorithms/topics/search/edit');
        const component = harness.routeDebugElement!.componentInstance as AlgorithmTopic;
        expect(component.canLeave()).toBe(true);
        const choice =
            harness.routeNativeElement!.querySelector<HTMLInputElement>('input[type=checkbox]')!;
        choice.click();
        harness.detectChanges();
        choice.click();
        harness.detectChanges();
        fill('topic-title', 'Updated');
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        expect(component.canLeave()).toBe(false);
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        confirm.mockReturnValue(true);
        expect(component.canLeave()).toBe(true);
        submit();
        expect(component.canLeave()).toBe(false);
        const req = http.expectOne(base + '/topics/search');
        expect(req.request.method).toBe('PATCH');
        req.flush({ ...topic, title: 'Updated' });
        await render();
        http.expectOne(base + '/catalog').flush(catalog);
        http.expectOne(base + '/topics/search').flush({ ...topic, title: 'Updated' });
        await render();
        expect(harness.routeNativeElement!.textContent).toContain('Updated');
    });
});
