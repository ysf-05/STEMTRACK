export const sources = {
  mytos: {
    provider: 'lever',
    board: 'mytos',
    employer: 'Mytos',
    homepage: 'https://www.mytos.bio/careers',
    market: 'GB',
  },
  cuspai: {
    provider: 'ashby',
    board: 'cuspai',
    employer: 'CuspAI',
    homepage: 'https://cusp.ai/',
    market: 'GB',
  },
  hiya: {
    provider: 'ashby',
    board: 'hiya',
    employer: 'Hiya',
    homepage: 'https://www.hiya.com/company/careers',
    market: 'GB',
  },
  sierra: {
    provider: 'ashby',
    board: 'Sierra',
    employer: 'Sierra',
    homepage: 'https://sierra.ai/uk/careers',
    market: 'GB',
  },
  planet: {
    provider: 'greenhouse',
    board: 'planetlabs',
    employer: 'Planet',
    homepage: 'https://www.planet.com/company/careers/',
    market: 'US',
  },
  audiomob: {
    provider: 'greenhouse',
    board: 'audiomob',
    employer: 'Audiomob',
    homepage: 'https://www.audiomob.com/careers',
    market: 'AE',
  },
  cern: {
    provider: 'smartrecruiters',
    board: 'CERN',
    employer: 'CERN',
    homepage: 'https://be-dep-abp.web.cern.ch/job-opportunities',
    market: 'CH',
  },
} as const;

export type SourceId = keyof typeof sources;

// The market orders source checks. The listing location supplies eligibility.
export const sourceOrder = Object.keys(sources) as SourceId[];

export const curatedSources = [
  {
    employer: 'UKRI / STFC',
    market: 'GB',
    homepage:
      'https://www.ukri.org/who-we-are/work-for-us/find-and-apply-for-a-job/internships-and-placements/',
  },
  {
    employer: 'Oak Ridge National Laboratory',
    market: 'US',
    homepage: 'https://www.ornl.gov/internships/suli/',
  },
  {
    employer: 'MBZUAI',
    market: 'AE',
    homepage:
      'https://mbzuai.ac.ae/academics/pathway-programs/mbzuai-global-research-internship-program',
  },
] as const;
