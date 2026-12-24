import { Marked, Renderer, type Tokens } from 'marked';

import { safeHttpUrl } from '../../lib/http-url';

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

    override code({ text }: Tokens.Code): string {
        return '<pre><code>' + escapeHtml(text) + '</code></pre>';
    }

    override link(token: Tokens.Link): string {
        // Never allow script/data schemes or protocol-relative URLs.
        if (
            (!token.href.startsWith('#') && !safeHttpUrl(token.href)) ||
            /[\s\\]/u.test(token.href)
        ) {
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

const markdown = new Marked({ gfm: true, async: false });

/** Returns untrusted HTML. Consumers must use Angular's normal HTML sanitization. */
export function renderMarkdown(source: string): string {
    return markdown.parse(source, { renderer: new MarkdownRenderer(), async: false });
}
