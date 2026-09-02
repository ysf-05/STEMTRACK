import type { ReactNode } from 'react';
import { Tag } from './Tag';

export function DetailHeroFooter({
  tags,
  children,
  label = 'Related topics',
}: {
  tags: string[];
  children?: ReactNode;
  label?: string;
}) {
  return (
    <div className="detail-hero-footer">
      <div className="tag-row detail-hero-tags" aria-label={label}>
        {tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
      </div>
      {children ? <div className="detail-hero-actions">{children}</div> : null}
    </div>
  );
}
