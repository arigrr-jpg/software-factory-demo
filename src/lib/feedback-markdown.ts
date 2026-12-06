/**
 * Turns a dropped markdown file (usually a `spec.md` written by the `to-spec`
 * skill) into the feedback form's title and description. Pure, so the
 * browser script and the unit tests share it.
 */

export interface MarkdownProposal {
    /** The first `# ` heading, or null when the file has none (the form keeps what was typed). */
    title: string | null;
    /** Everything else, trimmed. */
    description: string;
}

/** Whether a file looks like markdown, by extension or MIME type. */
export function isMarkdownFile(name: string, type: string): boolean {
    return /\.(md|markdown)$/i.test(name) || type === 'text/markdown';
}

export function proposalFromMarkdown(text: string): MarkdownProposal {
    const lines = text
        .replace(/^\uFEFF/, '')
        .replace(/\r\n?/g, '\n')
        .replace(/^---\n[\s\S]*?\n---\n/, '')
        .split('\n');
    const heading = lines.findIndex((line) => /^#\s+\S/.test(line));
    if (heading === -1) return { title: null, description: lines.join('\n').trim() };
    const title = lines[heading].replace(/^#\s+/, '').replace(/\s+#*\s*$/, '').trim();
    const description = [...lines.slice(0, heading), ...lines.slice(heading + 1)].join('\n').trim();
    return { title, description };
}
