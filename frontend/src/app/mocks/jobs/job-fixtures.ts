import type {
    JobLevel,
    JobMode,
    JobSource,
    ResumeOption,
    Salary,
    Vacancy,
} from '@entities/vacancy';

export const mockResumes: readonly ResumeOption[] = [
    { id: 'python-resume', title: 'Python Backend Developer — demo' },
    { id: 'angular-resume', title: 'Angular / Python Fullstack — demo' },
];

interface Seed {
    id: string;
    title: string;
    company: string;
    source: JobSource;
    location: string;
    level: JobLevel;
    mode: JobMode;
    salary: Salary | null;
    skills: readonly string[];
    description: string;
}

const seeds: readonly Seed[] = [
    {
        id: 'python-backend',
        title: 'Python Backend Developer',
        company: 'Demo Data Systems',
        source: 'hh',
        location: 'Moscow',
        level: 'middle',
        mode: 'remote',
        salary: { from: 180000, to: 250000, currency: 'RUB' },
        skills: ['Python', 'FastAPI', 'PostgreSQL', 'Docker'],
        description:
            'Build APIs for data-intensive services, write integration tests and maintain PostgreSQL migrations.',
    },
    {
        id: 'angular-fullstack',
        title: 'Angular / Python Fullstack Developer',
        company: 'Demo Web Studio',
        source: 'jooble',
        location: 'Riga',
        level: 'senior',
        mode: 'hybrid',
        salary: { from: 3500, to: 5000, currency: 'EUR' },
        skills: ['Angular', 'TypeScript', 'Python', 'Docker'],
        description:
            'Develop accessible business applications and collaborate on backend API contracts.',
    },
    {
        id: 'quant-developer',
        title: 'Quantitative Developer',
        company: 'Demo Market Research',
        source: 'hh',
        location: 'Moscow',
        level: 'senior',
        mode: 'office',
        salary: null,
        skills: ['Python', 'Pandas', 'NumPy', 'SQL'],
        description:
            'Build research tools for historical market data and strategy evaluation. Experience with time series is useful.',
    },
    {
        id: 'junior-python',
        title: 'Junior Python Developer',
        company: 'Demo Automation Lab',
        source: 'hh',
        location: 'Saint Petersburg',
        level: 'junior',
        mode: 'remote',
        salary: { from: 90000, to: 130000, currency: 'RUB' },
        skills: ['Python', 'SQL', 'Git'],
        description: 'Implement integrations and small services with mentoring and code review.',
    },
    {
        id: 'frontend-angular',
        title: 'Angular Developer',
        company: 'Demo Interface Works',
        source: 'remotive',
        location: 'Europe',
        level: 'senior',
        mode: 'remote',
        salary: { from: 5000, to: null, currency: 'EUR' },
        skills: ['Angular', 'TypeScript', 'RxJS', 'Playwright'],
        description:
            'Maintain a design system, deliver accessible features and improve test coverage.',
    },
    {
        id: 'data-engineer',
        title: 'Data Engineer',
        company: 'Demo Pipeline Co.',
        source: 'jooble',
        location: 'Berlin',
        level: 'middle',
        mode: 'hybrid',
        salary: { from: 4000, to: 5500, currency: 'EUR' },
        skills: ['Python', 'SQL', 'Airflow', 'PostgreSQL'],
        description: 'Design reliable data pipelines and monitor data quality.',
    },
    {
        id: 'lead-platform',
        title: 'Lead Platform Engineer',
        company: 'Demo Cloud Tools',
        source: 'remotive',
        location: 'Worldwide',
        level: 'lead',
        mode: 'remote',
        salary: null,
        skills: ['Python', 'Docker', 'Kubernetes', 'CI/CD'],
        description:
            'Lead engineering practices, deployment infrastructure and service reliability.',
    },
    {
        id: 'python-automation',
        title: 'Python Automation Engineer',
        company: 'Demo QA Systems',
        source: 'hh',
        location: 'Kazan',
        level: 'middle',
        mode: 'hybrid',
        salary: { from: null, to: 190000, currency: 'RUB' },
        skills: ['Python', 'pytest', 'Playwright'],
        description: 'Automate regression checks and build reliable test infrastructure.',
    },
    {
        id: 'fintech-backend',
        title: 'Backend Developer — Fintech',
        company: 'Demo Payment Services',
        source: 'remotive',
        location: 'Europe',
        level: 'middle',
        mode: 'remote',
        salary: { from: 4200, to: 6000, currency: 'EUR' },
        skills: ['Python', 'FastAPI', 'Redis', 'PostgreSQL'],
        description:
            'Implement robust ledger and reporting services with clear transaction boundaries.',
    },
    {
        id: 'junior-data',
        title: 'Junior Data Analyst',
        company: 'Demo Analytics',
        source: 'jooble',
        location: 'Riga',
        level: 'junior',
        mode: 'office',
        salary: { from: 1600, to: 2200, currency: 'EUR' },
        skills: ['Python', 'Pandas', 'SQL'],
        description: 'Explore datasets and prepare recurring reports for business teams.',
    },
    {
        id: 'fullstack-platform',
        title: 'Fullstack Platform Developer',
        company: 'Demo Platform Lab',
        source: 'hh',
        location: 'Moscow',
        level: 'lead',
        mode: 'remote',
        salary: { from: 280000, to: 360000, currency: 'RUB' },
        skills: ['Angular', 'Python', 'FastAPI', 'PostgreSQL'],
        description:
            'Design shared platform features, API architecture and frontend quality standards.',
    },
    {
        id: 'research-engineer',
        title: 'Research Software Engineer',
        company: 'Demo Statistical Research',
        source: 'remotive',
        location: 'Worldwide',
        level: 'senior',
        mode: 'remote',
        salary: null,
        skills: ['Python', 'NumPy', 'SciPy'],
        description: 'Turn experimental code into reproducible, tested research software.',
    },
];

export const jobSeed: readonly Vacancy[] = seeds.map((seed, index) => ({
    ...seed,
    externalId: 'demo-' + seed.id,
    publishedAt: new Date(Date.UTC(2026, 11, 24 - index, 10)).toISOString(),
    sourceUrl: 'https://example.com/jobs/' + seed.id,
    applyMode: seed.source === 'hh' ? 'api' : 'external',
    coverLetterRequired: seed.id === 'python-backend',
    favorite: false,
    archived: false,
    application: null,
}));
