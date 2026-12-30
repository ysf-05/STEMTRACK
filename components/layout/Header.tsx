'use client';
import { useState } from 'react';
import { AppLink as Link } from '@/components/shared/AppLink';
import {
  Compass,
  ChevronRight,
  Menu,
  Building2,
  Layers3,
  Mountain,
  Gamepad2,
  Telescope,
  BriefcaseBusiness,
  Bookmark,
} from 'lucide-react';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useSavedItems } from '@/hooks/use-saved-items';
import { TrailMap } from './TrailMap';
import { ThemeToggle } from './ThemeToggle';
import { Brand } from './Brand';
import { GlobalSearch } from '@/components/search/GlobalSearch';
const nav = [
  ['Discover', '/', Telescope],
  ['Tracker', '/opportunities', BriefcaseBusiness],
  ['My Track', '/my-track', Bookmark],
  ['Industries', '/industries', Layers3],
  ['Companies', '/companies', Building2],
  ['Arcade', '/games', Gamepad2],
] as const;
export function Header({ pathname = '', trailStep }: { pathname?: string; trailStep?:number }) {
  const savedCount = useSavedItems().opportunityIds.length;
  const savedBadge = savedCount > 0 && (
    <span className="rail-count" key={savedCount}>
      {savedCount}
      <span className="sr-only">
        {' '}
        saved {savedCount === 1 ? 'role' : 'roles'}
      </span>
    </span>
  );
  const [open, setOpen] = useState(false);
  const current = (href: string) =>
    pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
  return (
    <>
      <header className="site-header">
        <Brand />
        <nav aria-label="Primary navigation">
          {nav.map(([label, href, Icon]) => (
            <Link
              key={href}
              href={href}
              aria-current={current(href) ? 'page' : undefined}
            >
              <Icon size={18} aria-hidden />
              {label}
              {href === '/my-track' && savedBadge}
              <ChevronRight className="rail-arrow" aria-hidden />
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <GlobalSearch />
          <ThemeToggle />
          <Link
            className="btn"
            href="/personalise"
            aria-current={current('/personalise') ? 'page' : undefined}
          >
            <Mountain aria-hidden /> Path Finder
          </Link>
          <TrailMap step={trailStep} />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="menu-button" aria-label="Open navigation">
              <Menu />
            </SheetTrigger>
            <SheetContent className="mobile-nav" side="right">
              <SheetTitle>Explore STEMTRACK</SheetTitle>
              <SheetDescription>
                Find a role, explore careers or practise a skill.
              </SheetDescription>
              <nav>
                {nav.map(([label, href, Icon]) => (
                  <SheetClose
                    key={href}
                    nativeButton={false}
                    render={
                      <Link
                        href={href}
                        aria-current={current(href) ? 'page' : undefined}
                      />
                    }
                  >
                    <Icon size={18} aria-hidden />
                    {label}
                    {href === '/my-track' && savedBadge}
                  </SheetClose>
                ))}
              </nav>
              <SheetClose
                nativeButton={false}
                render={
                  <Link
                    className="btn"
                    href="/personalise"
                    aria-current={current('/personalise') ? 'page' : undefined}
                  />
                }
              >
                Path Finder
                <Compass aria-hidden />
              </SheetClose>
              <TrailMap step={trailStep} />
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <nav aria-label="Student tools" className="phone-nav">
        {(
          [
            ['Discover', '/', Telescope],
            ['Tracker', '/opportunities', BriefcaseBusiness],
            ['Path Finder', '/personalise', Compass],
            ['Arcade', '/games', Gamepad2],
            ['My Track', '/my-track', Bookmark],
          ] as const
        ).map(([label, url, Icon]) => (
          <Link
            key={url}
            href={url}
            aria-current={current(url) ? 'page' : undefined}
          >
            <Icon size={20} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
