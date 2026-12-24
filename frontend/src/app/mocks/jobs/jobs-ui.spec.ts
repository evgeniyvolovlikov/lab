import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { JobDetail } from '@pages/job-detail';
import { Jobs } from '@pages/jobs';

import { defaultJobQuery } from '@entities/vacancy';

import { apiErrorInterceptor } from '@shared/api';

import { JobStore } from './job-store';

describe('Jobs pages', () => {
    let harness: RouterTestingHarness;
    let http: HttpTestingController;
    let store: JobStore;

    beforeEach(() => {
        document.defaultView?.localStorage.removeItem('lab.language');
        store = new JobStore();
        TestBed.configureTestingModule({
            providers: [
                provideRouter([
                    { path: 'jobs', component: Jobs },
                    { path: 'jobs/:id', component: JobDetail },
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

    async function list(): Promise<void> {
        await render();
        http.expectOne((request) => request.url === '/api/jobs').flush(store.list(defaultJobQuery));
        await render();
    }

    async function detail(id: string): Promise<void> {
        await render();
        http.expectOne('/api/jobs/' + id).flush(store.detail(id) ?? null);
        await render();
    }

    function click(label: string): void {
        const button = Array.from(harness.routeNativeElement!.querySelectorAll('button')).find(
            (item) => item.textContent?.trim() === label,
        );
        expect(button).toBeDefined();
        button!.click();
        harness.detectChanges();
    }

    function fill(id: string, value: string): void {
        const element = harness.routeNativeElement!.querySelector<HTMLInputElement>('#' + id)!;
        element.value = value;
        element.dispatchEvent(
            new Event(element.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }),
        );
        harness.detectChanges();
    }

    it('renders results, navigates with search criteria, resets, handles mutation and retry', async () => {
        harness = await RouterTestingHarness.create('/jobs');
        await list();
        expect(harness.routeNativeElement?.textContent).toContain('Python Backend Developer');
        fill('job-search', 'FastAPI');
        fill('job-location', 'Moscow');
        click('Search');
        await list();
        expect(TestBed.inject(Router).url).toContain('q=FastAPI');
        click('Reset filters');
        await list();
        expect(TestBed.inject(Router).url).toBe('/jobs');
        click('Add to favorites');
        const update = http.expectOne('/api/jobs/python-backend/tracking');
        expect(update.request.body).toEqual({ favorite: true });
        update.flush({}, { status: 500, statusText: 'Server error' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not save changes');
        click('Add to favorites');
        const response = store.track('python-backend', { favorite: true });
        http.expectOne('/api/jobs/python-backend/tracking').flush(
            response.kind === 'success' ? response.value : null,
        );
        await list();
        expect(harness.routeNativeElement?.textContent).toContain('Remove from favorites');
        click('Refresh');
        await render();
        http.expectOne((request) => request.url === '/api/jobs').flush(
            {},
            { status: 500, statusText: 'Server error' },
        );
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not load vacancies');
        click('Retry');
        await list();
    });

    it('validates resume and required letter, submits and tracks an application', async () => {
        harness = await RouterTestingHarness.create('/jobs/python-backend');
        await detail('python-backend');
        click('Apply');
        click('Cancel');
        click('Apply');
        click('Send application');
        expect(
            harness.routeNativeElement?.querySelector('#job-letter-error')?.textContent?.trim(),
        ).toBe('Required field.');
        fill('job-resume', 'python-resume');
        fill('job-letter', 'My application');
        click('Send application');
        const application = http.expectOne('/api/jobs/python-backend/applications');
        const result = store.apply('python-backend', application.request.body);
        application.flush(result.kind === 'success' ? result.value : null);
        await detail('python-backend');
        expect(harness.routeNativeElement?.textContent).toContain('My application');
        fill('application-status', 'interview');
        const update = http.expectOne('/api/jobs/python-backend/tracking');
        expect(update.request.body).toEqual({ status: 'interview' });
        const changed = store.track('python-backend', update.request.body);
        update.flush(changed.kind === 'success' ? changed.value : null);
        await detail('python-backend');
        expect(harness.routeNativeElement?.textContent).toContain('Interview');
    });

    it('records an external application only on confirmation and displays missing vacancies', async () => {
        harness = await RouterTestingHarness.create('/jobs/angular-fullstack');
        await detail('angular-fullstack');
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        click('Record external application');
        http.expectNone('/api/jobs/angular-fullstack/applications');
        confirm.mockReturnValue(true);
        click('Record external application');
        const request = http.expectOne('/api/jobs/angular-fullstack/applications');
        expect(request.request.body).toEqual({ resumeId: '', coverLetter: '', method: 'manual' });
        request.flush({}, { status: 500, statusText: 'Server error' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Could not save changes');
        await harness.navigateByUrl('/jobs/missing');
        await render();
        http.expectOne('/api/jobs/missing').flush({}, { status: 404, statusText: 'Not found' });
        await render();
        expect(harness.routeNativeElement?.textContent).toContain('Vacancy not found');
    });
});
