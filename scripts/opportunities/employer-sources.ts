import { companies } from '../../data/companies.ts';
import approvedBoards from './approved-employer-boards.json' with { type: 'json' };

export interface EmployerSource {
  provider:
    | 'greenhouse'
    | 'lever'
    | 'ashby'
    | 'smartrecruiters'
    | 'workable'
    | 'pinpoint'
    | 'teamtailor';
  board: string;
  employer: string;
  homepage: string;
  market: string;
  greenhouseEmbedPath?: string;
  pinpointCareerOrigin?: string;
  teamtailorOrigin?: string;
  teamtailorTitle?: string;
  focus?: 'early-careers' | 'research';
}
export type SourceId = string;

const builtIn: Record<SourceId, EmployerSource> = {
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
  ramboll: {
    provider: 'smartrecruiters',
    board: 'Ramboll3',
    employer: 'Ramboll',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/Ramboll3',
  },
  assystem: {
    provider: 'smartrecruiters',
    board: 'ASSYSTEM',
    employer: 'Assystem',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/ASSYSTEM',
  },
  wd: {
    provider: 'smartrecruiters',
    board: 'WesternDigital',
    employer: 'Western Digital',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/WesternDigital',
  },
  bosch: {
    provider: 'smartrecruiters',
    board: 'BoschGroup',
    employer: 'Bosch',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/BoschGroup',
  },
  renesas: {
    provider: 'smartrecruiters',
    board: 'RenesasElectronics',
    employer: 'Renesas Electronics',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/RenesasElectronics',
  },
  continental: {
    provider: 'smartrecruiters',
    board: 'Continental',
    employer: 'Continental',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/Continental',
  },
  veolia: {
    provider: 'smartrecruiters',
    board: 'VeoliaEnvironnementSA',
    employer: 'Veolia',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/VeoliaEnvironnementSA',
  },
  sgs: {
    provider: 'smartrecruiters',
    board: 'SGS',
    employer: 'SGS',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/SGS',
  },
  turner: {
    provider: 'smartrecruiters',
    board: 'TurnerTownsend',
    employer: 'Turner & Townsend',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/TurnerTownsend',
  },
  bluescope: {
    provider: 'smartrecruiters',
    board: 'BlueScope',
    employer: 'BlueScope',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/BlueScope',
  },
  vantage: {
    provider: 'smartrecruiters',
    board: 'VantageSpecialtyChemicals',
    employer: 'Vantage Specialty Chemicals',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/VantageSpecialtyChemicals',
  },
  vvb: {
    provider: 'smartrecruiters',
    board: 'VVBEngineering',
    employer: 'VVB Engineering',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/VVBEngineering',
  },
  tsp: {
    provider: 'smartrecruiters',
    board: 'TSPEngineering',
    employer: 'TSP Engineering',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/TSPEngineering',
  },
  denso: {
    provider: 'smartrecruiters',
    board: 'DENSOINTERNATIONALEUROPE',
    employer: 'DENSO International Europe',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/DENSOINTERNATIONALEUROPE',
  },
  afry: {
    provider: 'smartrecruiters',
    board: 'AFRY',
    employer: 'AFRY',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/AFRY',
  },
  coffman: {
    provider: 'smartrecruiters',
    board: 'CoffmanEngineersInc',
    employer: 'Coffman Engineers',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/CoffmanEngineersInc',
  },
  avery: {
    provider: 'smartrecruiters',
    board: 'AveryDennison',
    employer: 'Avery Dennison',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/AveryDennison',
  },
  itw: {
    provider: 'smartrecruiters',
    board: 'ITW',
    employer: 'Illinois Tool Works',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/ITW',
  },
  lgc: {
    provider: 'smartrecruiters',
    board: 'LGCGroup',
    employer: 'LGC Group',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/LGCGroup',
  },
  canam: {
    provider: 'smartrecruiters',
    board: 'groupecanam',
    employer: 'Canam',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/groupecanam',
  },
  enviri: {
    provider: 'smartrecruiters',
    board: 'EnviriCorporation',
    employer: 'Enviri',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/EnviriCorporation',
  },
  solidigm: {
    provider: 'smartrecruiters',
    board: 'Solidigm',
    employer: 'Solidigm',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Solidigm',
  },
  microchip: {
    provider: 'smartrecruiters',
    board: 'Microchip',
    employer: 'Microchip Technology',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Microchip',
  },
  qad: {
    provider: 'smartrecruiters',
    board: 'QADInc',
    employer: 'QAD',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/QADInc',
  },
  biogen: {
    provider: 'smartrecruiters',
    board: 'Biogen',
    employer: 'Biogen',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Biogen',
  },
  cricut: {
    provider: 'smartrecruiters',
    board: 'Cricut',
    employer: 'Cricut',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Cricut',
  },
  abbvie: {
    provider: 'smartrecruiters',
    board: 'AbbVie',
    employer: 'AbbVie',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/AbbVie',
  },
  arista: {
    provider: 'smartrecruiters',
    board: 'AristaNetworks',
    employer: 'Arista Networks',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/AristaNetworks',
  },
  ukaea: {
    provider: 'smartrecruiters',
    board: 'UKAtomicEnergyAuthority',
    employer: 'UK Atomic Energy Authority',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/UKAtomicEnergyAuthority',
  },
  ornl: {
    provider: 'smartrecruiters',
    board: 'OakRidgeNationalLaboratory',
    employer: 'Oak Ridge National Laboratory',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/OakRidgeNationalLaboratory',
  },
  utac: {
    provider: 'smartrecruiters',
    board: 'UTAC',
    employer: 'UTAC',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/UTAC',
  },
  idiada: {
    provider: 'smartrecruiters',
    board: 'ApplusIDIADA1',
    employer: 'Applus IDIADA',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/ApplusIDIADA1',
  },
  alten: {
    provider: 'smartrecruiters',
    board: 'ALTEN',
    employer: 'ALTEN',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/ALTEN',
  },
  segula: {
    provider: 'smartrecruiters',
    board: 'SEGULATECHNO',
    employer: 'SEGULA Technologies',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/SEGULATECHNO',
  },
  servicenow: {
    provider: 'smartrecruiters',
    board: 'ServiceNow',
    employer: 'ServiceNow',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/ServiceNow',
  },
  intuitive: {
    provider: 'smartrecruiters',
    board: 'Intuitive',
    employer: 'Intuitive',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Intuitive',
  },
  statkraft: {
    provider: 'smartrecruiters',
    board: 'Statkraft1',
    employer: 'Statkraft',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/Statkraft1',
  },
  agilent: {
    provider: 'smartrecruiters',
    board: 'agilenttechnologies2',
    employer: 'Agilent Technologies',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/agilenttechnologies2',
  },
  syngenta: {
    provider: 'smartrecruiters',
    board: 'SyngentaGroup',
    employer: 'Syngenta Group',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/SyngentaGroup',
  },
  lonza: {
    provider: 'smartrecruiters',
    board: 'Lonza',
    employer: 'Lonza',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/Lonza',
  },
  sopra: {
    provider: 'smartrecruiters',
    board: 'SopraSteria1',
    employer: 'Sopra Steria',
    market: 'FR',
    homepage: 'https://careers.smartrecruiters.com/SopraSteria1',
  },
  asml: {
    provider: 'smartrecruiters',
    board: 'ASML1',
    employer: 'ASML',
    market: 'US',
    homepage: 'https://careers.smartrecruiters.com/ASML1',
  },
  'pa-consulting': {
    provider: 'smartrecruiters',
    board: 'PAConsulting',
    employer: 'PA Consulting',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/PAConsulting',
  },
  'edf-uk': {
    provider: 'smartrecruiters',
    board: 'EDF-UK',
    employer: 'EDF Energy',
    market: 'GB',
    homepage: 'https://careers.edfenergy.com/graduate-careers',
  },
  egis: {
    provider: 'smartrecruiters',
    board: 'EgisGroup',
    employer: 'Egis',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/EgisGroup',
  },
  'graphcore-early': {
    provider: 'greenhouse',
    board: 'graphcore-early-careers',
    employer: 'Graphcore',
    market: 'GB',
    homepage: 'https://www.graphcore.ai/early-careers',
  },
  graphcore: {
    provider: 'greenhouse',
    board: 'graphcore',
    employer: 'Graphcore',
    market: 'GB',
    homepage: 'https://www.graphcore.ai/jobs',
  },
  sharkninja: {
    provider: 'greenhouse',
    board: 'sharkninjaoperatingllc',
    employer: 'SharkNinja',
    market: 'GB',
    homepage: 'https://job-boards.greenhouse.io/sharkninjaoperatingllc',
  },
  olix: {
    provider: 'ashby',
    board: 'olix',
    employer: 'OLIX',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/olix',
  },
  redgate: {
    provider: 'ashby',
    board: 'red-gate',
    employer: 'Redgate',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/red-gate',
  },
  light: {
    provider: 'ashby',
    board: 'light-inc',
    employer: 'Light',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/light-inc',
  },
  isomorphic: {
    provider: 'greenhouse',
    board: 'isomorphiclabs',
    employer: 'Isomorphic Labs',
    market: 'GB',
    homepage: 'https://job-boards.greenhouse.io/isomorphiclabs',
  },
  'cambridge-consultants': {
    provider: 'greenhouse',
    board: 'cambridgeconsultantslimited',
    employer: 'Cambridge Consultants',
    market: 'GB',
    homepage: 'https://job-boards.greenhouse.io/cambridgeconsultantslimited',
  },
  wayve: {
    provider: 'ashby',
    board: 'wayve',
    employer: 'Wayve',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/wayve',
  },
  riverlane: {
    provider: 'greenhouse',
    board: 'riverlane',
    employer: 'Riverlane',
    market: 'GB',
    homepage: 'https://www.riverlane.com/jobs',
    greenhouseEmbedPath: 'https://www.riverlane.com/jobs',
  },
  causaly: {
    provider: 'ashby',
    board: 'causaly',
    employer: 'Causaly',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/causaly',
  },
  hiverge: {
    provider: 'ashby',
    board: 'hiverge',
    employer: 'Hiverge',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/hiverge',
  },
  recursion: {
    provider: 'greenhouse',
    board: 'recursionpharmaceuticals',
    employer: 'Recursion',
    market: 'GB',
    homepage: 'https://job-boards.greenhouse.io/recursionpharmaceuticals',
  },
  'octopus-energy': {
    provider: 'lever',
    board: 'octoenergy',
    employer: 'Octopus Energy',
    market: 'GB',
    homepage: 'https://jobs.lever.co/octoenergy',
  },
  dexory: {
    provider: 'greenhouse',
    board: 'dexory',
    employer: 'Dexory',
    market: 'GB',
    homepage: 'https://job-boards.greenhouse.io/dexory',
  },
  synthesia: {
    provider: 'ashby',
    board: 'synthesia',
    employer: 'Synthesia',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/synthesia',
  },
  elevenlabs: {
    provider: 'ashby',
    board: 'ElevenLabs',
    employer: 'ElevenLabs',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/ElevenLabs',
  },
  oxa: {
    provider: 'ashby',
    board: 'oxa',
    employer: 'Oxa',
    market: 'GB',
    homepage: 'https://jobs.ashbyhq.com/oxa',
  },
  aecom: {
    provider: 'smartrecruiters',
    board: 'AECOM2',
    employer: 'AECOM',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/AECOM2',
  },
  eurofins: {
    provider: 'smartrecruiters',
    board: 'Eurofins',
    employer: 'Eurofins',
    market: 'GB',
    homepage: 'https://careers.smartrecruiters.com/Eurofins',
  },
  cern: {
    provider: 'smartrecruiters',
    board: 'CERN',
    employer: 'CERN',
    homepage: 'https://be-dep-abp.web.cern.ch/job-opportunities',
    market: 'CH',
  },
} as const;

export const sources: Record<SourceId, EmployerSource> = { ...builtIn };
for (const [id, row] of Object.entries(approvedBoards) as [
  string,
  EmployerSource,
][]) {
  if (
    !/^[a-z][a-z0-9-]{1,63}$/.test(id) ||
    Object.hasOwn(sources, id) ||
    // Some verified Ashby tenant names use the employer's domain as one path segment.
    (!/^[a-z0-9-]+$/i.test(row.board) &&
      !(row.provider === 'ashby' && row.board.length <= 80 &&
        /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(row.board))) ||
    ![
      'greenhouse',
      'lever',
      'ashby',
      'smartrecruiters',
      'workable',
      'pinpoint',
      'teamtailor',
    ].includes(row.provider) ||
    !companies.some((company) => company.name === row.employer) ||
    new URL(row.homepage).protocol !== 'https:' ||
    row.greenhouseEmbedPath !== undefined ||
    (row.teamtailorOrigin !== undefined &&
      (row.provider !== 'teamtailor' ||
        !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(
          row.teamtailorOrigin,
        ))) ||
    (row.pinpointCareerOrigin !== undefined &&
      (row.provider !== 'pinpoint' ||
        !/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(
          row.pinpointCareerOrigin,
        )))
  )
    throw Error('Invalid approved employer registry entry: ' + id);
  sources[id] = Object.freeze(row);
}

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
