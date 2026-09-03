const editorialOnlyPatterns = [
  /^no prerequisite experience stated\.?$/i,
  /^confirm\b.*\b(?:source|listing|page)\b.*$/i,
  /^full requirements should be confirmed\b.*$/i,
];

function sentenceCase(value: string): string {
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return `${trimmed[0].toUpperCase()}${trimmed.slice(1)}`;
}

/**
 * Converts reviewed source notes into concise user-facing facts. The private
 * review record is deliberately left untouched as the provenance source.
 */
export function sanitizePublicCopy(value: string): string {
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) return '';

  if (/^source includes a nicotine-free requirement\.?$/i.test(normalized))
    return 'Applicants must meet the employer’s nicotine-free requirement.';

  const sourceAsks = normalized.match(/^source also asks for (.+?)\.?$/i);
  if (sourceAsks)
    return `The employer asks for ${sourceAsks[1].replace(/[.]$/, '')}.`;

  const clauses = normalized
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(
      (sentence) =>
        sentence &&
        !editorialOnlyPatterns.some((pattern) => pattern.test(sentence)),
    );

  const cleaned = clauses
    .join(' ')
    .replace(
      /;\s*source does not state automatic exclusion, so confirm permit eligibility directly\.?/gi,
      '.',
    )
    .replace(
      /;\s*confirm\b[^.]*\.?/gi,
      '.',
    )
    .trim();

  return sentenceCase(cleaned);
}

export function sanitizePublicCopyList(values: readonly string[]): string[] {
  return values.map(sanitizePublicCopy).filter(Boolean);
}
