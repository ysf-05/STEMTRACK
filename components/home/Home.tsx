import { AppLink as Link } from '@/components/shared/AppLink';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  Compass,
  Layers3,
} from 'lucide-react';
import { SignalLab } from './SignalLab';
import { industriesV2 } from '@/data/industries';
import { HomeOpportunities } from './HomeOpportunities';
import { GlobalSearch } from '@/components/search/GlobalSearch';

const destinations = [
  {
    title: 'Tracker',
    detail: 'Find and save live roles',
    href: '/opportunities',
    Icon: BriefcaseBusiness,
  },
  {
    title: 'Path Finder',
    detail: 'Explore options for your degree',
    href: '/personalise',
    Icon: Compass,
  },
  {
    title: 'Industries',
    detail: 'Compare sectors and careers',
    href: '/industries',
    Icon: Layers3,
  },
  {
    title: 'My Track',
    detail: 'Open your shortlist',
    href: '/my-track',
    Icon: Bookmark,
  },
];

export function Home() {
  return (
    <div className="discover">
      <section className="discover-intro">
        <div className="discover-lead">
          <h1>
            Find your next <em>step in STEM.</em>
          </h1>
          <p>
            Explore careers by degree and find internships, research placements
            and graduate roles.
          </p>
          <div className="discover-intro__search">
            <div className="discover-network" aria-hidden="true">
              <span className="discover-network__drawing">
                {Array.from({ length: 6 }, (_, index) => (
                  <i className="discover-network__edge" key={index} />
                ))}
                {Array.from({ length: 6 }, (_, index) => (
                  <i className="discover-network__node" key={index} />
                ))}
                <i className="discover-network__pulse" />
              </span>
            </div>
            <GlobalSearch trigger="hero" />
          </div>
        </div>
        <SignalLab />
      </section>
      <nav className="discover-destinations" aria-label="Explore STEMTRACK">
        {destinations.map(({ title, detail, href, Icon }) => (
          <Link
            key={href}
            href={href}
            className={title === 'My Track' ? undefined : 'discover-shortcut'}
          >
            <Icon aria-hidden="true" size={21} />
            <div>
              <strong>{title}</strong>
              <span>{detail}</span>
            </div>
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
        ))}
      </nav>
      <HomeOpportunities />
      <section className="discover-section">
        <header>
          <h2>Explore industries</h2>
          <Link href="/industries">
            All industries <ArrowRight size={16} />
          </Link>
        </header>
        <div className="discover-industries">
          {industriesV2.map((industry) => (
            <Link key={industry.id} href={`/industries/${industry.slug}`}>
              <strong>{industry.name}</strong>
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
