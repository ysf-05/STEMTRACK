import type { EmployerSource } from './employer-sources.ts';

const pageSize = 100;
const xmlEntities: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function field(xml: string, tag: string): string {
  const inner =
    new RegExp('<' + tag + '>([\\s\\S]*?)</' + tag + '>')
      .exec(xml)?.[1]
      ?.trim() ?? '';
  if (inner.startsWith('<![CDATA[') && inner.endsWith(']]>'))
    return inner.slice(9, -3);
  return inner.replace(
    /&(amp|lt|gt|quot|apos|#\d{1,7}|#x[\da-f]{1,6});/gi,
    (raw, entity: string) => {
      if (entity.startsWith('#')) {
        const hex = entity[1]?.toLowerCase() === 'x';
        const character = Number.parseInt(
          entity.slice(hex ? 2 : 1),
          hex ? 16 : 10,
        );
        return character <= 0x10ffff ? String.fromCodePoint(character) : raw;
      }
      return xmlEntities[entity] ?? raw;
    },
  );
}

export async function readTeamtailorBoard(
  config: EmployerSource,
  fetcher: typeof fetch,
) {
  const origin =
    config.teamtailorOrigin ?? `https://${config.board}.teamtailor.com`;
  const entries = [];
  const ids = new Set<string>();
  for (let offset = 0; offset <= 1000; offset += pageSize) {
    const response = await fetcher(
      `${origin}/jobs.rss?offset=${offset}&per_page=${pageSize}`,
      {
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok)
      throw Error(`Teamtailor feed returned HTTP ${response.status}`);
    if (
      !/\b(?:rss\+xml|xml)\b/i.test(response.headers.get('content-type') ?? '')
    )
      throw Error('Expected an XML feed from the registered board');
    const xml = await response.text();
    if (
      xml.length > 5_000_000 ||
      /<!DOCTYPE|<!ENTITY/i.test(xml) ||
      !/<rss\b[\s\S]*<channel>[\s\S]*<\/channel>\s*<\/rss>\s*$/i.test(xml)
    )
      throw Error('Unexpected Teamtailor feed envelope');
    const channel = xml.split('<item>')[0];
    if (
      field(channel, 'title').toLowerCase() !==
        (config.teamtailorTitle ?? config.employer).toLowerCase() ||
      new URL(field(channel, 'link')).origin !== origin
    )
      throw Error('Teamtailor feed does not match the registered employer');
    const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
    if (
      items.length > pageSize ||
      (xml.match(/<item>/g)?.length ?? 0) !== items.length
    )
      throw Error('Incomplete Teamtailor pagination');
    for (const [, item] of items) {
      const link = new URL(field(item, 'link'));
      const id = /^\/jobs\/(\d+)(?:-[a-z0-9-]+)?$/i.exec(link.pathname)?.[1];
      const guid = field(item, 'guid');
      const title = field(item, 'title');
      if (
        link.origin !== origin ||
        link.username ||
        link.password ||
        link.search ||
        link.hash ||
        !id ||
        !title ||
        !/^[a-f0-9-]{36}$/i.test(guid) ||
        ids.has(id)
      )
        throw Error('Invalid or repeated Teamtailor requisition identity');
      ids.add(id);
      const offices = [
        ...item.matchAll(/<tt:location>([\s\S]*?)<\/tt:location>/g),
      ];
      const countries = offices
        .map(([, office]) => field(office, 'tt:country'))
        .filter(Boolean);
      const location = offices
        .map(([, office]) =>
          [
            ...new Set(
              [field(office, 'tt:city'), field(office, 'tt:country')].filter(
                Boolean,
              ),
            ),
          ].join(', '),
        )
        .join('; ');
      const published = Date.parse(field(item, 'pubDate'));
      entries.push({
        id,
        title,
        countries,
        location,
        description: field(item, 'description'),
        sourceUrl: link.href,
        applicationUrl: link.href + '/applications/new',
        sourcePostedDate: Number.isFinite(published)
          ? new Date(published).toISOString().slice(0, 10)
          : undefined,
      });
    }
    if (items.length < pageSize) return entries;
  }
  throw Error('Teamtailor feed exceeded its bounded page budget');
}
