import { industriesV2 } from '@/data/industries';
import { IndustryCard } from './IndustryCard';
import { SectionHeading } from '@/components/shared/SectionHeading';
export function IndustryExplorer() {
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
          title="Eleven connected STEM landscapes"
          description="Each sector has its own technologies, functions and routes in."
        />
        <div className="industry-mosaic">
          {industriesV2.map((industry, index) => (
            <IndustryCard key={industry.id} industry={industry} index={index} />
          ))}
        </div>
      </section>
    </>
  );
}
