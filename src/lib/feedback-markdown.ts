export interface MarkdownProposal {
    title: string | null;
    description: string;
}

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
