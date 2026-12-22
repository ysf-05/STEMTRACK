import { AppLink as Link } from '@/components/shared/AppLink';
import { Brand } from './Brand';
const links = [
  ['About', '/about'],
  ['Methodology / Data', '/methodology'],
  ['Privacy', '/privacy'],
  ['Contact', '/contact'],
];
export function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <Brand />
      </div>
      <nav aria-label="Footer navigation">
        {links.map(([label, href]) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
      <span>STEMTRACK · 2026</span>
    </footer>
  );
}
