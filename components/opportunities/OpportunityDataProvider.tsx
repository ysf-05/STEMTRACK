'use client';
import { createContext, useContext } from 'react';
import type { PublicOpportunity } from '@/data/types';

const OpportunityDataContext = createContext<PublicOpportunity[] | null>(null);

export function OpportunityDataProvider({ items, children }: {
  items: PublicOpportunity[];
  children: React.ReactNode;
}) {
  return <OpportunityDataContext.Provider value={items}>{children}</OpportunityDataContext.Provider>;
}

/** Client features see public domain records, never the source adapter. */
export function usePublicOpportunities() {
  const items = useContext(OpportunityDataContext);
  if (!items) throw new Error('Opportunity data provider is required');
  return items;
}
