// Public ATS leads with direct vacancy evidence. No tenant guessing, catalogue
// writes, application probes, or closure decisions. Review ownership before use.
import { appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { collectSource, sources } from './source-pilot.ts';
import { opportunityRoleCategory } from '../../lib/opportunities/role-category.ts';
import { earlyCareerTitle, ethicalReview } from './eligibility-evidence.mjs';

const candidates = {
  greenhouse: [
    'legendcareers',
    'biohub',
    'cellsignalingtechnology79',
    'genscript',
    'acadiapharmaceuticalsinterns',
    'generalproximity',
    'billiontoone',
    'elementbiosciences',
    'precisionmedicinegroup',
    'praxisprecisionmedicines',
    'thealleninstitute',
    'themaritimeaquarium',
    'energysolutionsinternships',
    'olsson',
    'langanengineeringandenvironmentalservicesllc',
    'clenera',
    'prophet',
    'deliveroo',
  ],
  lever: [
    'genbio',
    'tahoebio-ai',
    'ammobia',
    'tri',
    'waabi',
    'advancedagrilytics',
    'bosonai',
    'ekimetrics',
    'shyftlabs',
    'ifm-us',
    'veeva',
  ],
  ashby: [
    'frontier-health',
    'raidium',
    'quantumdiamonds',
    'differential.bio',
    'sarjai',
    'lakeora',
    'uncountable',
    'rivianvw.tech',
    'blp-digital',
    'zenithon',
    'panther-life-sciences',
    'basis-research',
    'tandempv',
  ],
};
export function boardLeads(now = new Date(), all = false) {
  const connected = new Set(
    Object.values(sources).map((s) => s.provider + ':' + s.board.toLowerCase()),
  );
  const queue = Object.entries(candidates)
    .flatMap(([provider, boards]) =>
      boards.map((board) => ({ provider, board })),
    )
    .filter(({ provider, board }) => !connected.has(provider + ':' + board));
  if (all || queue.length <= 10) return queue;
  const offset = (Math.floor(now.getTime() / 86400000) * 10) % queue.length;
  return queue.concat(queue).slice(offset, offset + 10);
}

export function classifyLead(snapshot) {
  if (!snapshot.complete) return { state: 'incomplete' };
  const early = snapshot.postings.filter(
    (p) =>
      earlyCareerTitle.test(p.title) &&
      !ethicalReview(p.title, '', p.title) &&
      !['excluded-role', 'policy-review'].includes(p.triage?.reason),
  );
  const inScope = early.filter((p) => p.triage?.countries.length);
  const mix = {};
  for (const row of inScope) {
    const key =
      opportunityRoleCategory({ title: row.title, summary: '' }) ?? 'other';
    mix[key] = (mix[key] ?? 0) + 1;
  }
  return {
    state: 'checked',
    raw: snapshot.postings.length,
    early: early.length,
    located: inScope.length,
    focus: inScope.length - (mix.engineering ?? 0) - (mix.other ?? 0),
    mix,
  };
}
export async function checkBoardLeads(boards, fetcher = fetch) {
  const result = [];
  for (const board of boards) {
    const scan = await collectSource('discovery', fetcher, board);
    result.push({ ...board, ...classifyLead(scan) });
  }
  return result.sort(
    (a, b) =>
      (b.focus ?? 0) - (a.focus ?? 0) || (b.located ?? 0) - (a.located ?? 0),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const rows = await checkBoardLeads(
    boardLeads(new Date(), process.argv.includes('--all')),
  );
  const report = [
    '### Additional student boards awaiting review',
    '',
    'Discovery only. Confirm employer ownership, duties, eligibility and an active application before onboarding.',
    '',
    '| Board | Total | Early career | In scope by country | Priority functions |',
    '|---|---:|---:|---:|---:|',
  ];
  for (const r of rows) {
    console.log(JSON.stringify(r));
    report.push(
      '| ' +
        [
          r.provider + '/' + r.board,
          r.raw ?? 'Incomplete',
          r.early ?? '–',
          r.located ?? '–',
          r.focus ?? '–',
        ].join(' | ') +
        ' |',
    );
  }
  if (process.env.GITHUB_STEP_SUMMARY)
    await appendFile(process.env.GITHUB_STEP_SUMMARY, report.join('\n') + '\n');
}
