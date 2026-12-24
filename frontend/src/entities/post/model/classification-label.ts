import type { LanguageService } from '@shared/lib/i18n';

import { type PostClassification, type PostSummary, postTypes } from './post';

export function defaultPostTypes(): PostClassification[] {
    return postTypes.map((id) => ({ id, title: id, builtin: id }));
}

export function classificationLabel(item: PostClassification, i18n: LanguageService): string {
    return item.builtin ? i18n.translate(`blog.type.${item.builtin}`) : item.title;
}

export function postTypeLabel(post: PostSummary, i18n: LanguageService): string {
    const builtin = postTypes.find((type) => type === post.type);
    return post.typeTitle ?? (builtin ? i18n.translate(`blog.type.${builtin}`) : post.type);
}
