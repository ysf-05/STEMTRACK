import { mkdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const programmes = [
  {
    id: 'cambridge-sainsbury-research-interns',
    url: 'https://www.slcu.cam.ac.uk/careers/undergraduates/summer-research-projects',
    heading: 'undergraduate summer research projects',
  },
];

function date(text) {
  if (!text) return null;
  const timestamp = Date.parse(text + ' UTC');
  return Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString().slice(0, 10)
    : null;
}
const day = '(\\d{1,2} [A-Za-z]+ 20\\d{2})';

export function programmeStatus(html, heading, now) {
  const sections = html.split(/<h2[^>]*>/i);
  const programme = sections.find((section) =>
    section
      .split(/<\/h[2-4]>/i)[0]
      .toLowerCase()
      .includes(heading),
  );
  if (!programme) return { state: 'needs-review' };
  const text = programme
    .replace(/<[^>]*>/g, ' ')
    .replaceAll('&nbsp;', ' ')
    .replace(/\s+/g, ' ');
  const opens = date(
    new RegExp('applications open(?: on)? ' + day, 'i').exec(text)?.[1],
  );
  const closes = date(
    new RegExp('deadline:\\s*(?:[A-Za-z]+\\s+)?' + day, 'i').exec(text)?.[1],
  );
  const today = now.toISOString().slice(0, 10);
  if (
    !opens &&
    /application dates.{0,90}will be published/i.test(
      html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '),
    )
  )
    return { opens, closes, state: 'awaiting-dates' };
  return {
    opens,
    closes,
    state:
      closes && closes < today
        ? 'expired'
        : opens && opens > today
          ? 'upcoming'
          : 'needs-application-verification',
  };
}

export async function monitorResearchProgrammes(
  fetcher = fetch,
  now = new Date(),
) {
  return Promise.all(
    programmes.map(async (programme) => {
      const base = {
        id: programme.id,
        url: programme.url,
        checkedAt: now.toISOString(),
      };
      try {
        const response = await fetcher(programme.url, {
          redirect: 'error',
          signal: AbortSignal.timeout(8000),
          headers: {
            'User-Agent':
              'STEMTRACK programme monitor (+https://stemtrack.org/contact)',
          },
        });
        if (
          !response.ok ||
          !response.headers.get('content-type')?.includes('text/html')
        )
          return { ...base, state: 'unavailable', status: response.status };
        const text = await response.text();
        if (text.length > 3_000_000) return { ...base, state: 'needs-review' };
        return { ...base, ...programmeStatus(text, programme.heading, now) };
      } catch {
        return { ...base, state: 'unavailable' };
      }
    }),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const result = await monitorResearchProgrammes();
  await mkdir('artifacts/source-discovery', { recursive: true });
  await writeFile(
    'artifacts/source-discovery/research-programmes.json',
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result));
}
