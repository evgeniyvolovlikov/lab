import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    computed,
    inject,
    linkedSignal,
    signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormField, form, maxLength, required, validate } from '@angular/forms/signals';
import { ActivatedRoute, Router } from '@angular/router';

import { type Observable, catchError, forkJoin, map, of, startWith, switchMap } from 'rxjs';

import {
    type AlgorithmCatalog,
    CatalogApi,
    type ProblemDetail,
    type ProblemWrite,
    type Solution,
    type SolutionWrite,
    type Topic,
    difficulties,
    isProblemWrite,
    isSolutionWrite,
    isSourceUrl,
    materialStatuses,
    problemStatuses,
} from '@entities/algorithm-catalog';

import { ApiError } from '@shared/api';
import { pageRoutes, pageUrl } from '@shared/config';
import { LanguageService, type TranslationKey } from '@shared/lib';
import {
    Badge,
    type BreadcrumbItem,
    Breadcrumbs,
    Button,
    FieldFeedback,
    MarkdownEditor,
    MarkdownViewer,
    Select,
} from '@shared/ui';

interface Ready {
    readonly kind: 'ready';
    readonly topic: Topic;
    readonly catalog: AlgorithmCatalog;
    readonly detail: ProblemDetail | null;
}
type State = Ready | { readonly kind: 'loading' | 'error' | 'not-found' };

function blankProblem(): ProblemWrite {
    return {
        title: '',
        description: '',
        difficulty: 'easy',
        sourceUrl: '',
        categoryIds: [],
        topicIds: [],
        status: 'draft',
    };
}
function blankSolution(problemId: string): SolutionWrite {
    return {
        problemId,
        title: '',
        explanation: '',
        code: '',
        timeComplexity: '',
        spaceComplexity: '',
        notes: '',
        status: 'draft',
    };
}
@Component({
    selector: 'app-algorithm-problem',
    imports: [
        FieldFeedback,
        Breadcrumbs,
        Badge,
        Button,
        FormField,
        MarkdownEditor,
        MarkdownViewer,
        Select,
    ],
    templateUrl: './algorithm-problem.html',
    styleUrl: './algorithm-problem.scss',
    host: { '(window:beforeunload)': 'beforeUnload($event)' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlgorithmProblem {
    private readonly api = inject(CatalogApi);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    protected readonly i18n = inject(LanguageService);
    private readonly params = toSignal(this.route.paramMap, { requireSync: true });
    protected readonly topicId = computed(() => this.params().get('topicId') ?? '');
    protected readonly id = computed(() => this.params().get('id'));
    protected readonly topicUrl = computed(() => [
        pageUrl(pageRoutes.algorithms),
        'topics',
        this.topicId(),
    ]);
    private readonly refresh = signal(0);
    private readonly request = computed(() => ({
        topicId: this.topicId(),
        id: this.id(),
        refresh: this.refresh(),
    }));
    protected readonly state = toSignal(
        toObservable(this.request).pipe(
            switchMap(({ topicId, id }) =>
                forkJoin({
                    topic: this.api.topic(topicId),
                    catalog: this.api.list(),
                    detail: id ? this.api.problem(id) : of(null),
                }).pipe(
                    map(({ topic, catalog, detail }): State =>
                        (detail && !detail.problem.topicIds.includes(topicId)) ||
                        (!detail && topic.status === 'archived')
                            ? { kind: 'not-found' }
                            : { kind: 'ready', topic, catalog, detail },
                    ),
                    catchError((error: unknown) =>
                        of<State>({
                            kind:
                                error instanceof ApiError && error.status === 404
                                    ? 'not-found'
                                    : 'error',
                        }),
                    ),
                    startWith<State>({ kind: 'loading' }),
                ),
            ),
        ),
        { initialValue: { kind: 'loading' } as State },
    );
    private readonly initial = computed((): ProblemWrite => {
        const s = this.state();
        if (s.kind !== 'ready') return blankProblem();
        const p = s.detail?.problem;
        return p
            ? {
                  title: p.title,
                  description: p.description,
                  difficulty: p.difficulty,
                  sourceUrl: p.sourceUrl,
                  categoryIds: p.categoryIds,
                  topicIds: p.topicIds,
                  status: p.status,
              }
            : { ...blankProblem(), topicIds: [s.topic.id], categoryIds: s.topic.categoryIds };
    });
    protected readonly value = linkedSignal(() => this.initial());
    protected readonly editing = linkedSignal(() => !this.id());
    protected readonly fields = form(this.value, (p) => {
        required(p.title);
        validate(p.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        maxLength(p.title, 160);
        required(p.description);
        required(p.difficulty);
        required(p.status);
        validate(p.description, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        validate(p.sourceUrl, ({ value }) => (isSourceUrl(value()) ? null : { kind: 'url' }));
        maxLength(p.description, 100_000);
        maxLength(p.sourceUrl, 2048);
    });
    protected readonly solutionId = signal<string | null>(null);
    protected readonly solutionEditing = signal(false);
    protected readonly solutionValue = signal<SolutionWrite>(blankSolution(''));
    private readonly solutionBaseline = signal<SolutionWrite>(blankSolution(''));
    protected readonly solutionFields = form(this.solutionValue, (p) => {
        required(p.title);
        validate(p.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        maxLength(p.title, 160);
        maxLength(p.explanation, 100_000);
        required(p.status);
        required(p.code, { when: ({ valueOf }) => valueOf(p.status) === 'published' });
        validate(p.code, ({ value, valueOf }) =>
            valueOf(p.status) !== 'published' || value().trim() ? null : { kind: 'blank' },
        );
        maxLength(p.code, 100_000);
        maxLength(p.notes, 100_000);
        maxLength(p.timeComplexity, 120);
        maxLength(p.spaceComplexity, 120);
    });
    protected readonly availableTopics = computed(() => {
        const s = this.state();
        return s.kind === 'ready'
            ? [
                  ...s.catalog.topics,
                  ...(s.catalog.archivedTopics ?? []).filter((t) =>
                      this.value().topicIds.includes(t.id),
                  ),
              ]
            : [];
    });
    protected readonly difficultyOptions = computed(() =>
        difficulties.map((value) => ({
            value,
            label: this.i18n.translate(`algorithms.difficulty.${value}`),
        })),
    );
    protected readonly problemStatusOptions = computed(() =>
        problemStatuses.map((value) => ({
            value,
            label: this.i18n.translate(`algorithms.problem.status.${value}`),
        })),
    );
    protected readonly solutionStatusOptions = computed(() =>
        materialStatuses.map((value) => ({
            value,
            label: this.i18n.translate(`blog.status.${value}`),
        })),
    );
    protected readonly submitted = signal(false);
    protected readonly solutionSubmitted = signal(false);
    protected readonly pending = signal(false);
    protected readonly error = signal<TranslationKey | null>(null);
    protected readonly breadcrumbs = computed<readonly BreadcrumbItem[]>(() => {
        const state = this.state();
        const root = pageUrl(pageRoutes.algorithms);
        const items: BreadcrumbItem[] = [
            { label: this.i18n.translate('page.algorithms'), link: root },
        ];
        if (state.kind === 'ready') {
            const selected = this.route.snapshot.queryParamMap.get('category');
            const categories = state.catalog.categories.filter((item) =>
                state.topic.categoryIds.includes(item.id),
            );
            const category = categories.find((item) => item.id === selected) ?? categories[0];
            if (category)
                items.push({ label: category.name, link: [root, 'categories', category.id] });
            items.push({ label: state.topic.title, link: this.topicUrl() });
        }
        items.push({
            label:
                state.kind === 'ready' && state.detail
                    ? state.detail.problem.title
                    : this.i18n.translate(
                          this.id() ? 'algorithms.problem.notFound' : 'algorithms.problem.new',
                      ),
        });
        return items;
    });
    private readonly dirty = computed(
        () =>
            (this.editing() && JSON.stringify(this.value()) !== JSON.stringify(this.initial())) ||
            (this.solutionEditing() &&
                JSON.stringify(this.solutionValue()) !== JSON.stringify(this.solutionBaseline())),
    );
    canLeave(): boolean {
        return (
            !this.pending() &&
            (!this.dirty() || window.confirm(this.i18n.translate('blog.editor.discard')))
        );
    }
    protected beforeUnload(event: BeforeUnloadEvent): void {
        if (this.dirty() || this.pending()) event.preventDefault();
    }
    protected retry(): void {
        this.error.set(null);
        this.refresh.update((n) => n + 1);
    }
    protected begin(): void {
        this.submitted.set(false);
        this.value.set(this.initial());
        this.editing.set(true);
        this.error.set(null);
    }
    protected cancel(): void {
        if (!this.canLeave()) return;
        this.value.set(this.initial());
        this.editing.set(false);
        this.error.set(null);
    }
    protected toggleTopic(id: string, checked: boolean): void {
        if (id === this.topicId()) return;
        this.value.update((v) => ({
            ...v,
            topicIds: checked
                ? [...new Set([...v.topicIds, id])]
                : v.topicIds.filter((t) => t !== id),
        }));
    }
    protected save(event: Event): void {
        event.preventDefault();
        if (this.pending()) return;
        this.submitted.set(true);
        const v = this.value();
        const categoryIds = [
            ...new Set(
                this.availableTopics()
                    .filter((t) => v.topicIds.includes(t.id))
                    .flatMap((t) => t.categoryIds),
            ),
        ];
        const value = { ...v, categoryIds };
        if (this.fields().invalid() || !isProblemWrite(value)) {
            this.error.set('algorithms.problem.invalid');
            return;
        }
        const id = this.id();
        this.mutate(
            id ? this.api.updateProblem(id, value) : this.api.createProblem(value),
            (problem) => {
                this.editing.set(false);
                if (id) this.retry();
                else
                    void this.router.navigate([...this.topicUrl(), 'problems', problem.id], {
                        queryParamsHandling: 'preserve',
                    });
            },
        );
    }
    protected remove(): void {
        const id = this.id();
        if (
            !id ||
            this.pending() ||
            !window.confirm(this.i18n.translate('algorithms.problem.deleteConfirm'))
        )
            return;
        this.mutate(this.api.deleteProblem(id), () => {
            void this.router.navigate(this.topicUrl(), { queryParamsHandling: 'preserve' });
        });
    }
    protected beginSolution(solution?: Solution): void {
        const id = this.id();
        if (!id) return;
        const value = solution
            ? {
                  problemId: id,
                  title: solution.title,
                  explanation: solution.explanation,
                  code: solution.code,
                  timeComplexity: solution.timeComplexity,
                  spaceComplexity: solution.spaceComplexity,
                  notes: solution.notes,
                  status: solution.status,
              }
            : blankSolution(id);
        this.solutionSubmitted.set(false);
        this.solutionId.set(solution?.id ?? null);
        this.solutionValue.set(value);
        this.solutionBaseline.set(value);
        this.solutionEditing.set(true);
        this.error.set(null);
    }
    protected cancelSolution(): void {
        if (!this.canLeave()) return;
        this.solutionEditing.set(false);
        this.error.set(null);
    }
    protected saveSolution(event: Event): void {
        event.preventDefault();
        const id = this.id();
        if (!id || this.pending()) return;
        this.solutionSubmitted.set(true);
        const value = this.solutionValue();
        if (this.solutionFields().invalid() || !isSolutionWrite(value)) {
            this.error.set('algorithms.solution.invalid');
            return;
        }
        const solutionId = this.solutionId();
        this.mutate(
            solutionId
                ? this.api.updateSolution(id, solutionId, value)
                : this.api.createSolution(id, value),
            () => {
                this.solutionEditing.set(false);
                this.retry();
            },
        );
    }
    protected removeSolution(solution: Solution): void {
        const id = this.id();
        if (
            !id ||
            this.pending() ||
            !window.confirm(this.i18n.translate('algorithms.solution.deleteConfirm'))
        )
            return;
        this.mutate(this.api.deleteSolution(id, solution.id), () => this.retry());
    }
    private mutate<T>(request: Observable<T>, success: (value: T) => void): void {
        this.error.set(null);
        this.pending.set(true);
        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (value) => {
                this.pending.set(false);
                success(value);
            },
            error: (error: unknown) => {
                this.pending.set(false);
                this.error.set(
                    error instanceof ApiError && error.status === 409
                        ? 'algorithms.problem.inUse'
                        : 'algorithms.actionError',
                );
            },
        });
    }
}
