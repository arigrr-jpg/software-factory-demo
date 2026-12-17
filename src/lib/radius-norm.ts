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
const RADIUS_PATTERN: RegExp = /(?<![\w-])rounded(?:-[a-z0-9]+)*(?:-\[[^\]]*\])?(?![\w-])|border-radius\s*:[^;"}]*/g;

const TOKEN_RADIUS: RegExp = /var\(--radius-(box|control)\)/;

/** Whether one radius match is allowed in a file with the given exceptions. */
function isAllowed(match: string, exceptions: readonly string[]): boolean {
  if (match.startsWith('border-radius')) return TOKEN_RADIUS.test(match);
  return ALLOWED.includes(match) || exceptions.includes(match);
}

/** Returns every radius in `source` that the norm doesn't allow for `file` (a repo-relative path). */
export function findRadiusViolations(file: string, source: string): RadiusViolation[] {
  const exceptions: readonly string[] = RADIUS_EXCEPTIONS[file] ?? [];
  return source.split('\n').flatMap((text: string, index: number) =>
    Array.from(text.matchAll(RADIUS_PATTERN), ([match]: RegExpExecArray) => match)
      .filter((match: string) => !isAllowed(match, exceptions))
      .map((match: string) => ({ file, line: index + 1, match })),
  );
}
