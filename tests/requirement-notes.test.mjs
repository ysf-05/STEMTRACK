import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanNote, requirementNotes } from '../lib/requirement-notes.ts';

test('short employer requirements retain negation and literal text', () => {
  const note =
    'A degree&nbsp;is not required &amp; experience isn&#39;t mandatory.';
  assert.equal(
    cleanNote(note),
    "A degree is not required & experience isn't mandatory.",
  );
  assert.equal(requirementNotes([note]).abridged, false);
  assert.equal(requirementNotes().excerpt, '');
});
test('long notes use whole requirement excerpts, with all original text available', () => {
  const intro = 'About the team and our research. '.repeat(20);
  const degree = 'A chemistry degree is preferred but not required.';
  const restriction = 'All applicants must have the right to work in Canada.';
  const { notes, excerpt, abridged } = requirementNotes([
    intro + degree + ' ' + restriction,
  ]);
  assert.equal(abridged, true);
  assert.equal(excerpt, degree + ' … ' + restriction);
  assert.equal(notes[0], intro + degree + ' ' + restriction);
  assert.equal(requirementNotes([intro]).excerpt, '');
  assert.equal(
    requirementNotes([
      'Applicants must have ' +
        intro.replaceAll('.', '') +
        'or equivalent experience.',
    ]).excerpt,
    '',
  );
});

test('a technical task alone is not quoted as an applicant restriction', () => {
  const notes = [
    'This role requires the team to validate newly manufactured sensors. '.repeat(
      12,
    ),
  ];
  assert.equal(requirementNotes(notes).excerpt, '');
});
