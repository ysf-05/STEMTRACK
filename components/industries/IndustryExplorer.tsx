import { industriesV2 } from '@/data/industries';
import { careersV2 } from '@/data/careers';
import { AppLink as Link } from '@/components/shared/AppLink';
import { IndustryCard } from './IndustryCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
export function IndustryExplorer({
  field,
  work,
}: {
  field?: string;
  work?: string;
}) {
  const visible = industriesV2.filter((industry) => {
    if (!field && !work) return true;
    return (
      (!work && field && industry.stemFields.includes(field)) ||
      careersV2.some(
        (career) =>
          (career.industries.includes(industry.name) ||
            industry.careerIds.includes(career.id)) &&
          (!field || career.stemFields.includes(field)) &&
          (!work || career.workStyles.some((style) => style === work)),
      )
    );
  });

  return (
    <>
      <section className="pagehero industries-hero">
        <p className="eyebrow">STEMTRACK INDUSTRY LANDSCAPE</p>
        <h1>Where in the economy could STEM take you?</h1>
        <p>
          Explore the sectors where scientific and technical thinking becomes
          products, infrastructure, healthcare and climate solutions.
        </p>
      </section>
      <section className="experience-section">
        <SectionHeading
          eyebrow="THE LANDSCAPE"
          title={
            field || work
              ? [field, work].filter(Boolean).join(' · ')
              : 'Explore STEM industries'
          }
          description="Each sector has its own technologies, functions and routes in."
        />
        {(field || work) && (
          <Link className="btn" href="/industries">
            Show all industries
          </Link>
        )}
        {visible.length === 0 && <p>No industries match those preferences.</p>}
        <div className="industry-mosaic">
          {visible.map((industry, index) => (
            <IndustryCard key={industry.id} industry={industry} index={index} />
          ))}
        </div>
      </section>
    </>
  );
}
