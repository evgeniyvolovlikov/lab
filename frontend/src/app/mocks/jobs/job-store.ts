import {
    type ApplicationStatus,
    COVER_LETTER_LIMIT,
    JOB_PAGE_SIZE,
    type JobDetail,
    type JobPage,
    type JobQuery,
    type Vacancy,
    applicationStatuses,
} from '@entities/vacancy';

import { jobSeed, mockResumes } from './job-fixtures';

type Mutation =
    | { readonly kind: 'success'; readonly value: Vacancy }
    | { readonly kind: 'invalid' | 'not-found' | 'conflict' };

export class JobStore {
    constructor(private jobs: readonly Vacancy[] = jobSeed) {}

    snapshot(): readonly Vacancy[] {
        return this.jobs;
    }

    list(query: JobQuery): JobPage {
        const counts = {
            active: this.jobs.filter((job) => !job.archived).length,
            favorites: this.jobs.filter((job) => job.favorite && !job.archived).length,
            applications: this.jobs.filter((job) => !!job.application && !job.archived).length,
            interviews: this.jobs.filter(
                (job) => job.application?.status === 'interview' && !job.archived,
            ).length,
        };
        const terms = query.q.toLowerCase().split(/\s+/).filter(Boolean);
        const location = query.location.toLowerCase();
        const filtered = this.jobs
            .filter((job) => {
                if (query.view === 'archive' ? !job.archived : job.archived) return false;
                if (query.view === 'favorites' && !job.favorite) return false;
                if (query.view === 'applications' && !job.application) return false;
                const haystack = [job.title, job.company, job.description, ...job.skills]
                    .join(' ')
                    .toLowerCase();
                return (
                    terms.every((term) => haystack.includes(term)) &&
                    job.location.toLowerCase().includes(location) &&
                    (query.source === 'all' || query.source === job.source) &&
                    (query.level === 'all' || query.level === job.level) &&
                    (query.mode === 'all' || query.mode === job.mode) &&
                    (query.salary === 'all' || job.salary !== null)
                );
            })
            .sort((a, b) =>
                query.sort === 'oldest'
                    ? a.publishedAt.localeCompare(b.publishedAt)
                    : b.publishedAt.localeCompare(a.publishedAt),
            );
        const page = Math.min(query.page, Math.max(1, Math.ceil(filtered.length / JOB_PAGE_SIZE)));
        return {
            items: filtered.slice((page - 1) * JOB_PAGE_SIZE, page * JOB_PAGE_SIZE),
            total: filtered.length,
            page,
            pageSize: JOB_PAGE_SIZE,
            counts,
        };
    }

    detail(id: string): JobDetail | undefined {
        const vacancy = this.jobs.find((job) => job.id === id);
        return vacancy
            ? { vacancy, resumes: vacancy.applyMode === 'api' ? mockResumes : [] }
            : undefined;
    }

    track(id: string, value: unknown): Mutation {
        const job = this.detail(id)?.vacancy;
        if (!job) return { kind: 'not-found' };
        if (!value || typeof value !== 'object' || Object.keys(value).length !== 1)
            return { kind: 'invalid' };
        if ('favorite' in value && typeof value.favorite === 'boolean')
            return this.replace({ ...job, favorite: value.favorite });
        if ('archived' in value && typeof value.archived === 'boolean')
            return this.replace({ ...job, archived: value.archived });
        if (
            'status' in value &&
            applicationStatuses.some((status) => status === value.status) &&
            job.application
        ) {
            return this.replace({
                ...job,
                application: { ...job.application, status: value.status as ApplicationStatus },
            });
        }
        return { kind: 'invalid' };
    }

    apply(id: string, value: unknown): Mutation {
        const job = this.detail(id)?.vacancy;
        if (!job) return { kind: 'not-found' };
        if (job.archived || job.application) return { kind: 'conflict' };
        if (
            !value ||
            typeof value !== 'object' ||
            !('method' in value) ||
            !('resumeId' in value) ||
            !('coverLetter' in value) ||
            typeof value.resumeId !== 'string' ||
            typeof value.coverLetter !== 'string' ||
            value.coverLetter.length > COVER_LETTER_LIMIT
        )
            return { kind: 'invalid' };
        const letter = value.coverLetter.trim();
        const api = job.applyMode === 'api';
        if (
            api
                ? value.method !== 'api' ||
                  !mockResumes.some((resume) => resume.id === value.resumeId) ||
                  (job.coverLetterRequired && !letter)
                : value.method !== 'manual' || !!value.resumeId || !!letter
        )
            return { kind: 'invalid' };
        return this.replace({
            ...job,
            application: {
                status: 'applied',
                appliedAt: new Date().toISOString(),
                resumeId: api ? value.resumeId : null,
                coverLetter: letter,
                method: api ? 'api' : 'manual',
            },
        });
    }

    private replace(value: Vacancy): Mutation {
        this.jobs = this.jobs.map((job) => (job.id === value.id ? value : job));
        return { kind: 'success', value };
    }
}
