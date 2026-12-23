import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import { Marked, Renderer, type Tokens } from 'marked';

function escapeHtml(text: string): string {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

class MarkdownRenderer extends Renderer {
    override html({ text }: Tokens.HTML | Tokens.Tag): string {
        return escapeHtml(text);
    }

    override heading({ tokens, depth }: Tokens.Heading): string {
        // The surrounding page owns the document's H1.
        const level = Math.min(6, depth + 1);
        return '<h' + level + '>' + this.parser.parseInline(tokens) + '</h' + level + '>';
    }

    override code({ text, lang }: Tokens.Code): string {
        const language = lang?.trim().split(/\s+/)[0]?.toLowerCase();
        const code =
            language && hljs.getLanguage(language)
                ? hljs.highlight(text, { language, ignoreIllegals: true }).value
                : escapeHtml(text);
        return '<pre><code>' + code + '</code></pre>';
    }

    override link(token: Tokens.Link): string {
        // Never allow script/data schemes or protocol-relative URLs.
        if (!/^(?:https?:\/\/|#)/i.test(token.href) || /[\s\\]/u.test(token.href)) {
            return this.parser.parseInline(token.tokens);
        }
        return super.link(token);
    }

    override image(token: Tokens.Image): string {
        // Only deliberate public assets; remote trackers and arbitrary API URLs are disallowed.
        if (
            !/^\/images\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:png|jpe?g|webp|gif|avif)$/i.test(
                token.href,
            )
        ) {
            return escapeHtml(token.text);
        }
        return super.image(token);
    }
}

let markdown: Marked | undefined;

function createMarkdown(): Marked {
    for (const [name, language] of Object.entries({
        bash,
        javascript,
        json,
        python,
        sql,
        typescript,
    })) {
        hljs.registerLanguage(name, language);
    }

    return new Marked({ gfm: true, async: false });
}

/** Returns untrusted HTML. Consumers must use Angular's normal HTML sanitization. */
export function renderMarkdown(source: string): string {
    markdown ??= createMarkdown();
    return markdown.parse(source, { renderer: new MarkdownRenderer(), async: false });
}
