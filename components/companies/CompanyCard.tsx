import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, MapPin } from 'lucide-react';
import type { Company } from '@/data/types';
import { Tag } from '@/components/shared/Tag';
import { SaveButton } from '@/components/saved/SaveButton';

export function CompanyCard({
  company,
  featured,
  openings,
  intake,
  query,
}: {
  company: Company;
  featured?: boolean;
  openings?: number;
  intake?: { students: number; fresh: number };
  query?: Record<string, string>;
}) {
  const isFeatured = featured ?? company.featured;
  const params = new URLSearchParams({ employer: company.name });
  for (const [key, value] of Object.entries(query ?? {}))
    if (value) params.set(key, value);
  return (
    <article
      className={
        isFeatured ? 'company-card company-card--featured' : 'company-card'
      }
      data-company-id={company.id}
    >
      <div className="company-card__heading">
        <div className="company-card__meta">
          <p className="eyebrow">{company.companyType}</p>
          {openings ? (
            <Link className="vacancy-link" href={'/opportunities?' + params}>
              {openings} {openings === 1 ? 'role' : 'roles'} ↗
            </Link>
          ) : (
            isFeatured && <span className="featured-label">Featured</span>
          )}
        </div>
        <h3>{company.name}</h3>
      </div>
      <p>{company.shortDescription}</p>
      <div className="tag-row">
        {company.industries.slice(0, 2).map((item) => (
          <Tag key={item}>{item}</Tag>
        ))}
      </div>
      {intake && (
        <div className="intake-details">
          {intake.fresh ? (
            <Link href={'/opportunities?' + params + '&verified=7d'}>
              {intake.fresh} verified in 7 days ↗
            </Link>
          ) : (
            <span>Awaiting fresh checks</span>
          )}
          {intake.students > 0 && (
            <Link href={'/opportunities?' + params + '&stage=Undergraduate'}>
              {intake.students} undergraduate ↗
            </Link>
          )}
        </div>
      )}
      <dl className="company-card__facts">
        <div>
          <dt>STEM backgrounds</dt>
          <dd>{company.stemFields.slice(0, 4).join(' · ')}</dd>
        </div>
        <div>
          <dt>Locations</dt>
          <dd className="company-location">
            <MapPin />
            {[
              ...new Set(
                company.locationDetails?.map((place) => place.country) ??
                  company.locations,
              ),
            ]
              .slice(0, 4)
              .join(' · ')}
          </dd>
        </div>
      </dl>
      <div className="entity-card-actions">
        <SaveButton type="company" id={company.id} title={company.name} />
        <Link href={`/companies/${company.slug}`}>
          Explore employer
          <ArrowRight />
        </Link>
      </div>
    </article>
  );
}
