import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    afterNextRender,
    computed,
    inject,
    input,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormField, form, maxLength, required, validate } from '@angular/forms/signals';

import {
    type ClassificationKind,
    PostApi,
    type PostClassification,
    type PostFilters,
    classificationKinds,
    classificationLabel,
    defaultPostTypes,
} from '@entities/post';

import { ApiError } from '@shared/api';
import { LanguageService, type TranslationKey } from '@shared/lib/i18n';
import { Button } from '@shared/ui/button';
import { Dialog } from '@shared/ui/dialog';
import { FieldFeedback } from '@shared/ui/field-feedback';
import { Icon } from '@shared/ui/icon';
import { type TabItem, Tabs } from '@shared/ui/tabs';

export interface ClassificationCreated {
    readonly kind: ClassificationKind;
    readonly item: PostClassification;
}

@Component({
    selector: 'app-post-classification-manager',
    imports: [FieldFeedback, Button, Dialog, FormField, Icon, NgTemplateOutlet, Tabs],
    templateUrl: './post-classification-manager.html',
    styleUrl: './post-classification-manager.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostClassificationManager {
    readonly filters = input.required<PostFilters>();
    readonly createOnly = input(false);
    readonly disabled = input(false);
    readonly changed = output<void>();
    readonly created = output<ClassificationCreated>();
    readonly busy = output<boolean>();
    private readonly api = inject(PostApi);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);
    private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');
    protected readonly i18n = inject(LanguageService);
    protected readonly kinds = classificationKinds;
    protected readonly open = signal(false);
    protected readonly activeKind = signal<ClassificationKind>('types');
    protected readonly search = signal('');
    protected readonly editing = signal<{ kind: ClassificationKind; id?: string } | null>(null);
    protected readonly name = signal({ title: '' });
    protected readonly fields = form(this.name, (path) => {
        required(path.title);
        maxLength(path.title, 80);
        validate(path.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        validate(path.title, ({ value }) =>
            this.editing()?.kind === 'tags' && (value().trim().length > 40 || value().includes(','))
                ? { kind: 'tags' }
                : null,
        );
    });
    protected readonly submitted = signal(false);
    protected readonly pending = signal(false);
    protected readonly error = signal<TranslationKey | null>(null);
    protected readonly groups = computed<Record<ClassificationKind, readonly PostClassification[]>>(
        () => ({
            types: this.filters().types ?? defaultPostTypes(),
            categories: this.filters().categories,
            tags: this.filters().tagDefinitions ?? [],
        }),
    );

    protected readonly tabs = computed<readonly TabItem<ClassificationKind>[]>(() =>
        this.kinds.map((value) => ({
            value,
            label: this.i18n.translate(
                value === 'types'
                    ? 'blog.classification.typesShort'
                    : `blog.classification.${value}`,
            ),
            disabled: this.pending(),
        })),
    );
    protected readonly visibleItems = computed(() => {
        const query = this.search().trim().toLowerCase();
        return this.groups()[this.activeKind()].filter((item) =>
            this.label(item).toLowerCase().includes(query),
        );
    });

    protected changeKind(kind: ClassificationKind): void {
        if (this.pending()) return;
        this.activeKind.set(kind);
        this.search.set('');
        this.cancel();
    }

    protected setSearch(event: Event): void {
        this.search.set((event.target as HTMLInputElement).value);
    }

    protected changeOpen(open: boolean): void {
        if (this.pending()) return;
        this.open.set(open);
        this.changeKind('types');
    }

    protected label(item: PostClassification): string {
        return classificationLabel(item, this.i18n);
    }

    protected begin(kind: ClassificationKind, item?: PostClassification): void {
        this.submitted.set(false);
        this.editing.set({ kind, id: item?.id });
        this.name.set({ title: item ? this.label(item) : '' });
        this.error.set(null);
        afterNextRender(() => this.nameInput()?.nativeElement.focus(), { injector: this.injector });
    }

    protected cancel(): void {
        this.editing.set(null);
        this.error.set(null);
    }

    protected save(event: Event): void {
        event.preventDefault();
        const edit = this.editing();
        if (!edit || this.pending() || this.disabled()) return;
        this.submitted.set(true);
        const title = this.name().title.trim();
        if (
            this.fields().invalid() ||
            (edit.kind === 'tags' && (title.length > 40 || title.includes(',')))
        ) {
            this.error.set('blog.classification.invalid');
            return;
        }
        this.setPending(true);
        this.error.set(null);
        const request = edit.id
            ? this.api.updateClassification(edit.kind, edit.id, title)
            : this.api.createClassification(edit.kind, title);
        request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            next: (item) => {
                if (!edit.id) this.created.emit({ kind: edit.kind, item });
                this.search.set('');
                this.changed.emit();
                this.setPending(false);
                this.cancel();
            },
            error: (error: unknown) => this.fail(error, 'blog.classification.duplicate'),
        });
    }

    protected remove(kind: ClassificationKind, item: PostClassification): void {
        if (
            this.pending() ||
            this.disabled() ||
            !window.confirm(this.i18n.translate('blog.classification.confirmDelete'))
        )
            return;
        this.setPending(true);
        this.error.set(null);
        this.api
            .deleteClassification(kind, item.id)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.changed.emit();
                    this.setPending(false);
                    this.cancel();
                },
                error: (error: unknown) => this.fail(error, 'blog.classification.inUse'),
            });
    }

    private setPending(value: boolean): void {
        this.pending.set(value);
        this.busy.emit(value);
    }

    private fail(error: unknown, conflict: TranslationKey): void {
        this.setPending(false);
        this.error.set(
            error instanceof ApiError && error.status === 409
                ? conflict
                : 'blog.classification.error',
        );
    }
}
