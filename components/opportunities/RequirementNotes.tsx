import { requirementNotes } from '@/lib/requirement-notes';

export function RequirementNotes({ notes }: { notes?: string[] }) {
  const info = requirementNotes(notes);
  if (!info.notes.length) return null;
  return (
    <div className="requirement-notes">
      {info.excerpt && (
        <p>
          {info.abridged && <strong>Excerpt · </strong>}
          {info.excerpt}
        </p>
      )}
      {info.abridged && (
        <details>
          <summary>Read full requirements</summary>
          {info.notes.map((text, i) => (
            <p key={i}>{text}</p>
          ))}
        </details>
      )}
    </div>
  );
}
