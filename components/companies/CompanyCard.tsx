import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight, MapPin } from 'lucide-react';
import type { Company } from '@/data/types';
import { Tag } from '@/components/shared/Tag';

export function CompanyCard({
  company,
  featured,
}: {
  company: Company;
  featured?: boolean;
}) {
  const isFeatured = featured ?? company.featured;
  return (
    <article
      className={
        isFeatured ? 'company-card company-card--featured' : 'company-card'
      }
      data-company-id={company.id}
    >
      <div className="company-card__heading">
        {isFeatured && <span className="featured-label">Featured</span>}
        <p className="eyebrow">{company.companyType}</p>
        <h3>{company.name}</h3>
      </div>
      <p>{company.shortDescription}</p>
      <div className="tag-row">
        {company.industries.slice(0, 2).map((item) => (
          <Tag key={item}>{item}</Tag>
        ))}
      </div>
      <dl className="company-card__facts">
        <div>
          <dt>STEM backgrounds</dt>
          <dd>{company.stemFields.slice(0, 4).join(' · ')}</dd>
        </div>
        <div>
          <dt>Regions</dt>
          <dd className="company-location">
            <MapPin />
            {company.locations.slice(0, 4).join(' · ')}
          </dd>
        </div>
      </dl>
      <Link href={`/companies/${company.slug}`}>
        Explore employer
        <ArrowRight />
      </Link>
    </article>
  );
}
