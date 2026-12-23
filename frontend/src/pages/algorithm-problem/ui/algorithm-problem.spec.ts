import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import type { AlgorithmCatalog, Problem, Solution, Topic } from '@entities/algorithm-catalog';

import { apiErrorInterceptor } from '@shared/api';

import { AlgorithmProblem } from './algorithm-problem';

const dates = { createdAt: '2026-12-24', updatedAt: '2026-12-24' };
const topic: Topic = {
    ...dates,
    id: 'search',
    title: 'Search',
    type: 'algorithm',
    summary: 'Search',
    theory: 'Theory',
    implementation: '',
    timeComplexity: '',
    spaceComplexity: '',
    categoryIds: ['arrays'],
    status: 'published',
};
const catalog: AlgorithmCatalog = {
    categories: [
        { ...dates, id: 'arrays', name: 'Arrays', description: '', topicCount: 1, problemCount: 1 },
    ],
    topics: [topic, { ...topic, id: 'other', title: 'Other' }],
    problems: [],
    solvedCount: 0,
};
const problem: Problem = {
    ...dates,
    id: 'find',
    title: 'Find target',
    description: 'Find the target.',
    difficulty: 'easy',
    sourceUrl: 'https://example.com',
    categoryIds: ['arrays'],
    topicIds: ['search'],
    status: 'draft',
};
const solution: Solution = {
    ...dates,
    id: 'solve',
    problemId: 'find',
    title: 'Iterative',
    explanation: 'Explanation',
    code: 'return 0',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(1)',
    notes: 'Notes',
    status: 'published',
};
const base = '/api/algorithms';
const page = '/algorithms/topics/search/problems/';

describe('Algorithm problem page', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;
    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    {
                        path: 'algorithms/topics/:topicId/problems/new',
                        component: AlgorithmProblem,
                    },
                    {
                        path: 'algorithms/topics/:topicId/problems/:id',
                        component: AlgorithmProblem,
                    },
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
    async function flush(detail = true, solutions: Solution[] = [solution]): Promise<void> {
        await render();
        http.expectOne(base + '/topics/search').flush(topic);
        http.expectOne(base + '/catalog').flush(catalog);
        if (detail) http.expectOne(base + '/problems/find').flush({ problem, solutions });
        await render();
    }
    async function open(id = 'find'): Promise<void> {
        harness = await RouterTestingHarness.create(page + id);
        await flush(id !== 'new');
    }
    function click(name: string): void {
        [...harness.routeNativeElement!.querySelectorAll('button')]
            .find((b) => b.textContent?.trim() === name)!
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
    function component(): AlgorithmProblem {
        return harness.routeDebugElement!.componentInstance as AlgorithmProblem;
    }
    it('creates a linked problem, validates input and protects unsaved changes', async () => {
        await open('new');
        submit();
        expect(harness.routeNativeElement!.querySelector('[role=alert]')).not.toBeNull();
        fill('problem-title', 'Find target');
        fill('problem-description', 'Find the target.');
        const checkbox = [
            ...harness.routeNativeElement!.querySelectorAll<HTMLInputElement>(
                'input[type=checkbox]',
            ),
        ][1]!;
        checkbox.click();
        harness.detectChanges();
        checkbox.click();
        harness.detectChanges();
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        expect(component().canLeave()).toBe(false);
        const event = new Event('beforeunload', { cancelable: true });
        window.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        confirm.mockReturnValue(true);
        submit();
        const request = http.expectOne(base + '/problems');
        expect(request.request.body).toMatchObject({
            title: 'Find target',
            topicIds: ['search'],
            categoryIds: ['arrays'],
        });
        expect(component().canLeave()).toBe(false);
        request.flush(problem);
        await flush();
        expect(harness.routeNativeElement!.textContent).toContain('Find target');
    });
    it('edits and cancels, persists changes, blocks deletion with solutions', async () => {
        await open();
        click('Edit problem');
        click('Cancel');
        click('Edit problem');
        fill('problem-title', 'Changed');
        submit();
        const req = http.expectOne(base + '/problems/find');
        expect(req.request.method).toBe('PATCH');
        req.flush({ ...problem, title: 'Changed' });
        await flush();
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        click('Delete problem');
        http.expectNone(base + '/problems/find');
        confirm.mockReturnValue(true);
        click('Delete problem');
        http.expectOne(base + '/problems/find').flush({}, { status: 409, statusText: 'Conflict' });
        await render();
        expect(harness.routeNativeElement!.textContent).toContain('Delete linked solutions first');
    });
    it('adds, edits, cancels and deletes solutions', async () => {
        await open();
        click('New solution');
        submit();
        expect(harness.routeNativeElement!.querySelector('[role=alert]')).not.toBeNull();
        fill('solution-title', 'Recursive');
        fill('solution-code', 'return 1');
        submit();
        const req = http.expectOne(base + '/problems/find/solutions');
        expect(req.request.body).toMatchObject({
            problemId: 'find',
            title: 'Recursive',
            code: 'return 1',
        });
        req.flush({ ...solution, id: 'second', title: 'Recursive' });
        await flush(true, [solution, { ...solution, id: 'second', title: 'Recursive' }]);
        click('Edit solution');
        click('Cancel');
        click('Edit solution');
        fill('solution-title', 'Updated');
        submit();
        const update = http.expectOne(base + '/problems/find/solutions/solve');
        expect(update.request.method).toBe('PATCH');
        update.flush({ ...solution, title: 'Updated' });
        await flush();
        vi.spyOn(window, 'confirm').mockReturnValue(true);
        click('Delete solution');
        http.expectOne(base + '/problems/find/solutions/solve').flush(null, {
            status: 204,
            statusText: 'No Content',
        });
        await flush(true, []);
        expect(harness.routeNativeElement!.querySelector('article')).toBeNull();
    });
    it('retries failed loading and shows missing relation', async () => {
        harness = await RouterTestingHarness.create(page + 'find');
        await render();
        http.expectOne(base + '/topics/search').flush(
            {},
            { status: 503, statusText: 'Unavailable' },
        );
        await render();
        click('Retry');
        await render();
        http.match(base + '/topics/search')
            .find((r) => !r.cancelled)!
            .flush(topic);
        http.match(base + '/catalog')
            .find((r) => !r.cancelled)!
            .flush(catalog);
        http.match(base + '/problems/find')
            .find((r) => !r.cancelled)!
            .flush({ problem: { ...problem, topicIds: ['other'] }, solutions: [] });
        await render();
        expect(harness.routeNativeElement!.textContent).toContain('Problem not found');
    });
});
