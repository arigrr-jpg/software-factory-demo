/**
 * Whether a main-nav link is the current section for a request path.
 *
 * `path` is the page's pathname without a trailing slash (`/` for the home page).
 * `activePrefix` widens the match when the link points to one page of a section,
 * e.g. the latest Monthly summary, which stays active on every `/resumen/...` page.
 */
export function isNavLinkActive(path: string, href: string, activePrefix?: string): boolean {
    if (href === '/') return path === '/' || path.startsWith('/accounts');
    if (activePrefix) return path === activePrefix || path.startsWith(`${activePrefix}/`);
    return path.startsWith(href);
}
