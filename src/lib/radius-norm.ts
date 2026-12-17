/**
 * The corner-radius norm from the style guide: `rounded-box` (8 px) for what groups content,
 * `rounded-control` (12 px) for buttons and fields, `rounded-full` for what is round. Everything
 * else is a violation unless it is one of the listed exceptions.
 */

export interface RadiusViolation {
  file: string;
  line: number;
  match: string;
}

/** Exceptions that keep today's radius: Traza chart marks, the card chip and the nav's `lg:rounded-none`. */
export const RADIUS_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = {
  'src/dev/factory.astro': ['rounded-sm', 'rounded', 'rounded-t'],
  'src/components/PaymentCard.astro': ['rounded-md'],
  'src/components/AppNav.astro': ['rounded-none'],
};

const ALLOWED: readonly string[] = ['rounded-box', 'rounded-control', 'rounded-full'];

// A `rounded` utility (any side or corner, any size, arbitrary value) or a CSS `border-radius`.
const RADIUS_PATTERN = /(?<![\w-])rounded(?:-[a-z0-9]+)*(?:-\[[^\]]*\])?(?![\w-])|border-radius\s*:[^;"}]*/g;

/** Returns every radius in `source` that the norm doesn't allow for `file` (a repo-relative path). */
export function findRadiusViolations(file: string, source: string): RadiusViolation[] {
  const exceptions: readonly string[] = RADIUS_EXCEPTIONS[file] ?? [];
  const violations: RadiusViolation[] = [];
  source.split('\n').forEach((text: string, index: number) => {
    for (const [match] of text.matchAll(RADIUS_PATTERN)) {
      if (match.startsWith('border-radius')) {
        if (!/var\(--radius-(box|control)\)/.test(match)) violations.push({ file, line: index + 1, match });
        continue;
      }
      if (!ALLOWED.includes(match) && !exceptions.includes(match)) violations.push({ file, line: index + 1, match });
    }
  });
  return violations;
}
