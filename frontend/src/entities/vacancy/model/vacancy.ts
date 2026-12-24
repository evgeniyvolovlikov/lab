export const jobSources = ['hh', 'jooble', 'remotive'] as const;
export const jobLevels = ['junior', 'middle', 'senior', 'lead'] as const;
export const jobModes = ['remote', 'hybrid', 'office'] as const;
export const jobViews = ['all', 'favorites', 'applications', 'archive'] as const;
export const jobSorts = ['newest', 'oldest'] as const;
export const applicationStatuses = [
    'applied',
    'interview',
    'offer',
    'rejected',
    'withdrawn',
] as const;
export const JOB_PAGE_SIZE = 6;
export const COVER_LETTER_LIMIT = 4000;

export type JobSource = (typeof jobSources)[number];
export type JobLevel = (typeof jobLevels)[number];
export type JobMode = (typeof jobModes)[number];
export type JobView = (typeof jobViews)[number];
export type ApplicationStatus = (typeof applicationStatuses)[number];

export interface Salary {
    readonly from: number | null;
    readonly to: number | null;
    readonly currency: string;
}

export interface JobApplication {
    readonly status: ApplicationStatus;
    readonly appliedAt: string;
    readonly resumeId: string | null;
    readonly coverLetter: string;
    readonly method: 'api' | 'manual';
}

export interface Vacancy {
    readonly id: string;
    readonly externalId: string;
    readonly source: JobSource;
    readonly title: string;
    readonly company: string;
    readonly location: string;
    readonly level: JobLevel;
    readonly mode: JobMode;
    readonly salary: Salary | null;
    readonly skills: readonly string[];
    readonly publishedAt: string;
    readonly description: string;
    readonly sourceUrl: string;
    readonly applyMode: 'api' | 'external';
    readonly coverLetterRequired: boolean;
    readonly favorite: boolean;
    readonly archived: boolean;
    readonly application: JobApplication | null;
}

export interface JobQuery {
    readonly q: string;
    readonly location: string;
    readonly source: JobSource | 'all';
    readonly level: JobLevel | 'all';
    readonly mode: JobMode | 'all';
    readonly salary: 'all' | 'specified';
    readonly view: JobView;
    readonly sort: (typeof jobSorts)[number];
    readonly page: number;
}

export interface JobPage {
    readonly items: readonly Vacancy[];
    readonly total: number;
    readonly page: number;
    readonly pageSize: number;
    readonly counts: {
        readonly active: number;
        readonly favorites: number;
        readonly applications: number;
        readonly interviews: number;
    };
}

export interface ResumeOption {
    readonly id: string;
    readonly title: string;
}

export interface JobDetail {
    readonly vacancy: Vacancy;
    readonly resumes: readonly ResumeOption[];
}

export interface ApplicationWrite {
    readonly resumeId: string;
    readonly coverLetter: string;
    readonly method: 'api' | 'manual';
}

export type TrackingWrite =
    | { readonly favorite: boolean }
    | { readonly archived: boolean }
    | { readonly status: ApplicationStatus };

export interface QueryParams {
    get(name: string): string | null;
}

function choice<T extends string>(raw: string | null, values: readonly T[], fallback: T): T {
    return values.find((value) => raw === value) ?? fallback;
}

export function parseJobQuery(params: QueryParams): JobQuery {
    const page = Number(params.get('page'));
    return {
        q: (params.get('q') ?? '').trim().slice(0, 200),
        location: (params.get('location') ?? '').trim().slice(0, 100),
        source: choice(params.get('source'), ['all', ...jobSources], 'all'),
        level: choice(params.get('level'), ['all', ...jobLevels], 'all'),
        mode: choice(params.get('mode'), ['all', ...jobModes], 'all'),
        salary: choice(params.get('salary'), ['all', 'specified'], 'all'),
        view: choice(params.get('view'), jobViews, 'all'),
        sort: choice(params.get('sort'), jobSorts, 'newest'),
        page: Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10000) : 1,
    };
}

export const defaultJobQuery = parseJobQuery({ get: () => null });

export function isJobId(value: string): boolean {
    return /^[a-zA-Z0-9_-]{1,120}$/.test(value);
}

export function safeJobUrl(value: string): string | null {
    try {
        const url = new URL(value);
        return (url.protocol === 'https:' || url.protocol === 'http:') &&
            !url.username &&
            !url.password
            ? url.href
            : null;
    } catch {
        return null;
    }
}

export function formatJobSalary(salary: Salary | null, locale: string): string | null {
    if (!salary || (salary.from === null && salary.to === null)) return null;
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    const from = salary.from === null ? '' : number.format(salary.from);
    const to = salary.to === null ? '' : number.format(salary.to);
    return (
        (from && to ? from + ' – ' + to : from ? '≥ ' + from : '≤ ' + to) + ' ' + salary.currency
    );
}
