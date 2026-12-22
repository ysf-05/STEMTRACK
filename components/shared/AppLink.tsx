import { forwardRef, type AnchorHTMLAttributes } from 'react';

type AppLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

// Keep native links for deep links, modified clicks and pre-hydration visits.
// The workspace upgrades supported in-tab clicks without Vinext RSC prefetch.
export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(
  function AppLink({ href, children, ...props }, ref) {
    return <a ref={ref} href={href} {...props}>{children}</a>;
  },
);
