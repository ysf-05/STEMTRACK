// These are displayed as text, never HTML. Keep the full source wording available.
const entities: Record<string, string> = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&rsquo;': '’',
  '&mdash;': '—',
  '&ndash;': '–',
};
export function cleanNote(text: string) {
  return text
    .replace(
      /&(?:nbsp|amp|quot|#39|rsquo|mdash|ndash);/g,
      (match) => entities[match],
    )
    .replace(/\s+/g, ' ')
    .trim();
}
const education =
  /\b(?:enroll?ed|enrolment|enrollment|pursuing|stud(?:ying|ium)|undergraduate|final.year|penultimate|bachelor(?:’s|'s|s)?|master(?:’s|'s|s)?|ph\.?d|degree|graduation|graduating|dipl[oô]me|étudiant|hochschulabschluss)\b/i;
const restriction =
  /\b(?:(?:candidates?|students?|applicants?|you) (?:must|need to|are required to)|eligible|authori[sz](?:ation|ed)|sponsorship|citizen(?:ship)?|right to work|mandatory)\b/i;
export function requirementNotes(raw: string[] = []) {
  const notes = raw.map(cleanNote).filter(Boolean);
  const whole = notes.join(' ');
  if (whole.length <= 330) return { notes, excerpt: whole, abridged: false };
  // Use complete source sentences only. Do not cut out a qualifier or rewrite eligibility.
  const sentences = notes
    .flatMap((t) => t.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ü])/u))
    .filter((s) => s.length >= 24 && s.length <= 280);
  const qualifications = sentences.filter((s) => education.test(s));
  const degree =
    qualifications.find((s) =>
      /\b(?:degree|enroll?ed|pursuing|must|graduation)\b/i.test(s),
    ) ?? qualifications[0];
  const rule = sentences.find(
    (s) =>
      s !== degree &&
      restriction.test(s) &&
      (degree?.length ?? 0) + s.length <= 330,
  );
  const excerpt = [degree, rule].filter(Boolean).join(' … ');
  return { notes, excerpt, abridged: true };
}
