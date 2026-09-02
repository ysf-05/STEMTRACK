import { insightsV2 } from '@/data/insights';
import { InsightFeature } from './InsightFeature';
import { InsightCard } from './InsightCard';
import { SectionHeading } from '@/components/shared/SectionHeading';

const categories = [
  'Careers',
  'Industries & Technology',
  'Applications',
  'Research & Study',
  'Skills & Work',
];

export function InsightsLanding() {
  const featured = insightsV2.find((item) => item.featured) ?? insightsV2[0];
  const secondary = insightsV2
    .filter((item) => item.id !== featured.id)
    .slice(0, 3);
  const practicalGuides = insightsV2.filter(
    (item) =>
      insightsV2.filter((candidate) => candidate.category === item.category)
        .length < 2,
  );
  return (
    <>
      <section className="publication-masthead">
        <p>STEMTRACK</p>
        <h1>INSIGHTS</h1>
        <span>
          Careers · technology · applications · research · ways of working
        </span>
      </section>
      <section className="editorial-lead">
        <InsightFeature insight={featured} />
        <div>
          {secondary.map((item) => (
            <InsightCard key={item.id} insight={item} compact />
          ))}
        </div>
      </section>
      <section className="experience-section latest-section">
        <SectionHeading
          eyebrow="LATEST"
          title="Ideas for an informed STEM career"
        />
        <div className="insight-grid">
          {insightsV2.slice(1, 5).map((item) => (
            <InsightCard key={item.id} insight={item} />
          ))}
        </div>
      </section>
      {categories.map((category) => {
        const items = insightsV2.filter((item) => item.category === category);
        return (
          items.length >= 2 && (
            <section className="editorial-rail" key={category}>
              <SectionHeading
                eyebrow={category.toUpperCase()}
                title={category}
              />
              <div>
                {items.map((item) => (
                  <InsightCard key={item.id} insight={item} compact />
                ))}
              </div>
            </section>
          )
        );
      })}
      {practicalGuides.length >= 2 && (
        <section className="editorial-rail">
          <SectionHeading
            eyebrow="PRACTICAL GUIDES"
            title="Put ideas into practice"
          />
          <div>
            {practicalGuides.map((item) => (
              <InsightCard key={item.id} insight={item} compact />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
