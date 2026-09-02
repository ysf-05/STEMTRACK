import { forwardRef, type AnchorHTMLAttributes } from 'react';

type AppLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
};

/**
 * Reliable document navigation for the current Vinext release.
 *
 * Vinext's production next/link shim currently throws while setting up RSC
 * prefetches and again during client navigation. A normal anchor preserves
 * semantic links, keyboard behaviour, history, query strings and browser Back
 * while avoiding the broken interception path.
 */
export const AppLink = forwardRef<HTMLAnchorElement, AppLinkProps>(
  function AppLink({ href, children, ...props }, ref) {
    return <a ref={ref} href={href} {...props}>{children}</a>;
  },
);
