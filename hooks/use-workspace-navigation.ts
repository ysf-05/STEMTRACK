'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { PublicOpportunity } from '@/data/types';
import { isWorkspaceRoute } from '@/lib/workspace-routes';
import { metadataForPage } from '@/lib/site-metadata';

function updateHead(pathname: string, opportunity?: PublicOpportunity) {
  const { openGraph, robots, description } = metadataForPage(
    pathname,
    opportunity,
  );
  document.title = openGraph.title;
  document
    .querySelector('link[rel="canonical"]')
    ?.setAttribute('href', openGraph.url);
  const fields = {
    description,
    robots: robots.index ? 'index, follow' : 'noindex, follow',
    'og:title': openGraph.title,
    'og:type': openGraph.type,
    'og:url': openGraph.url,
    'og:description': description,
    'twitter:title': openGraph.title,
    'twitter:description': description,
  };
  for (const [name, value] of Object.entries(fields)) {
    document
      .querySelector('meta[name="' + name + '"], meta[property="' + name + '"]')
      ?.setAttribute('content', value);
  }
}

export function useWorkspaceNavigation(
  initialPath: string,
  catalogue: PublicOpportunity[],
  initialOpportunity?: PublicOpportunity,
) {
  const [route, setRoute] = useState({
    pathname: initialPath,
    visit: 0,
    scroll: 0,
  });
  const entry = useRef(0);
  const positions = useRef(new Map<number, number>());
  const slug = /^\/opportunities\/([^/]+)$/.exec(route.pathname)?.[1];
  const opportunity = slug
    ? (catalogue.find((row) => row.slug === slug) ??
      (slug === initialOpportunity?.slug ? initialOpportunity : undefined))
    : undefined;

  useEffect(() => {
    // Development and server-backed builds use Vinext's document lifecycle.
    if (process.env.STEMTRACK_BROWSER_CATALOGUE !== '1') return;
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    entry.current = history.state?.stemtrackEntry ?? 0;
    history.replaceState(
      { ...history.state, stemtrackEntry: entry.current },
      '',
    );

    function show(pathname: string, next: number, scroll = 0) {
      positions.current.set(entry.current, window.scrollY);
      entry.current = next;
      setRoute((current) => ({ pathname, visit: current.visit + 1, scroll }));
    }
    function navigate(event: Event, url: URL) {
      if (url.origin !== location.origin || url.hash) return;
      if (!isWorkspaceRoute(url.pathname)) {
        const detail = /^\/opportunities\/([^/]+)$/.exec(url.pathname)?.[1];
        if (!detail || !catalogue.some((row) => row.slug === detail)) return;
      }
      event.preventDefault();
      const next = entry.current + 1;
      history.pushState({ stemtrackEntry: next }, '', url);
      show(url.pathname, next);
    }
    function click(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const link =
        event.target instanceof Element && event.target.closest('a[href]');
      if (
        !(link instanceof HTMLAnchorElement) ||
        link.hasAttribute('download') ||
        (link.target && link.target !== '_self')
      )
        return;
      navigate(event, new URL(link.href));
    }
    function submit(event: SubmitEvent) {
      const form = event.target;
      if (
        event.defaultPrevented ||
        !(form instanceof HTMLFormElement) ||
        !form.matches('form.omni[method="get" i], form.omni:not([method])')
      )
        return;
      const url = new URL(form.action);
      for (const [key, value] of new FormData(form)) {
        if (typeof value === 'string' && value)
          url.searchParams.append(key, value);
      }
      navigate(event, url);
    }
    function restore(event: Event) {
      const next = (event as CustomEvent<number>).detail;
      if (typeof next !== 'number') return;
      event.preventDefault();
      if (next !== entry.current)
        show(location.pathname, next, positions.current.get(next));
    }
    document.addEventListener('click', click);
    document.addEventListener('submit', submit);
    window.addEventListener('stemtrack:restore', restore);
    return () => {
      document.removeEventListener('click', click);
      document.removeEventListener('submit', submit);
      window.removeEventListener('stemtrack:restore', restore);
      history.scrollRestoration = previous;
    };
  }, [catalogue]);

  useLayoutEffect(() => {
    if (!route.visit) return;
    document.querySelector('main')?.focus({ preventScroll: true });
    window.scrollTo({ top: route.scroll, behavior: 'instant' });
  }, [route]);
  useLayoutEffect(() => {
    if (route.visit) updateHead(route.pathname, opportunity);
  }, [route, opportunity]);

  return { ...route, opportunity };
}
