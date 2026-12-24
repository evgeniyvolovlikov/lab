import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    model,
    output,
    signal,
} from '@angular/core';
import { FormField, form, maxLength, required, validate } from '@angular/forms/signals';

import {
    type PostCategory,
    type PostClassification,
    type PostStatus,
    type PostType,
    type PostWrite,
    classificationLabel,
    defaultPostTypes,
    isPostWrite,
    parseTags,
    postLimits,
} from '@entities/post';

import { LanguageService } from '@shared/lib/i18n';
import { Button } from '@shared/ui/button';
import { FieldFeedback } from '@shared/ui/field-feedback';
import { MarkdownEditor } from '@shared/ui/markdown-editor';
import { Select, type SelectOption } from '@shared/ui/select';
import { Textarea } from '@shared/ui/textarea';

export interface PostEditorValue {
    title: string;
    excerpt: string;
    content: string;
    type: PostType;
    categoryId: string;
    additionalCategoryIds: readonly string[];
    tags: string;
    status: PostStatus;
}

@Component({
    selector: 'app-post-editor',
    imports: [FieldFeedback, Button, FormField, MarkdownEditor, Select, Textarea],
    templateUrl: './post-editor.html',
    styleUrl: './post-editor.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostEditor {
    readonly value = model.required<PostEditorValue>();
    readonly categories = input.required<readonly PostCategory[]>();
    readonly pending = input(false);
    readonly materialTypes = input<readonly PostClassification[]>(defaultPostTypes());
    readonly tags = input<readonly string[]>([]);
    readonly saved = output<PostWrite>();
    protected readonly i18n = inject(LanguageService);
    protected readonly limits = postLimits;
    protected readonly submitted = signal(false);
    protected readonly fields = form(this.value, (path) => {
        required(path.title);
        maxLength(path.title, postLimits.title);
        validate(path.title, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        required(path.excerpt);
        maxLength(path.excerpt, postLimits.excerpt);
        validate(path.excerpt, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        required(path.content);
        maxLength(path.content, postLimits.content);
        validate(path.content, ({ value }) => (value().trim() ? null : { kind: 'blank' }));
        required(path.categoryId);
        required(path.type);
        required(path.status);
        maxLength(path.tags, postLimits.tagInput);
        validate(path.tags, ({ value }) => {
            const tags = parseTags(value());
            return tags.length > postLimits.tags || tags.some((tag) => tag.length > postLimits.tag)
                ? { kind: 'tags' }
                : null;
        });
    });

    protected readonly types = computed<readonly SelectOption<PostType>[]>(() =>
        this.materialTypes().map((item) => ({
            value: item.id,
            label: classificationLabel(item, this.i18n),
        })),
    );
    protected readonly categoryOptions = computed<readonly SelectOption[]>(() => [
        { value: '', label: this.i18n.translate('blog.editor.chooseCategory'), disabled: true },
        ...this.categories().map(({ id, title }) => ({ value: id, label: title })),
    ]);
    protected readonly otherCategories = computed(() =>
        this.categories().filter((category) => category.id !== this.value().categoryId),
    );

    protected toggleCategory(id: string, checked: boolean): void {
        this.value.update((value) => ({
            ...value,
            additionalCategoryIds: checked
                ? [...new Set([...value.additionalCategoryIds, id])]
                : value.additionalCategoryIds.filter((item) => item !== id),
        }));
    }

    protected addTag(event: Event): void {
        const select = event.target as HTMLSelectElement;
        if (select.value)
            this.value.update((value) => ({
                ...value,
                tags: [...new Set([...parseTags(value.tags), select.value])].join(', '),
            }));
        select.value = '';
    }

    protected readonly statuses = computed<readonly SelectOption<PostStatus>[]>(() =>
        (this.value().status === 'archived'
            ? (['archived'] as const)
            : (['draft', 'published'] as const)
        ).map((value) => ({ value, label: this.i18n.translate(`blog.status.${value}`) })),
    );

    protected submit(event: Event): void {
        event.preventDefault();
        if (this.pending()) return;
        this.submitted.set(true);
        const value = this.value();
        const { additionalCategoryIds, ...fields } = value;
        const categoryIds = [...new Set([value.categoryId, ...additionalCategoryIds])];
        const payload: PostWrite = {
            ...fields,
            ...(categoryIds.length > 1 ? { categoryIds } : {}),
            title: value.title.trim(),
            excerpt: value.excerpt.trim(),
            tags: parseTags(value.tags),
        };
        if (
            this.fields().invalid() ||
            !isPostWrite(payload) ||
            !this.materialTypes().some((item) => item.id === payload.type) ||
            !this.categories().some(({ id }) => id === payload.categoryId)
        )
            return;
        this.saved.emit(payload);
    }
}
