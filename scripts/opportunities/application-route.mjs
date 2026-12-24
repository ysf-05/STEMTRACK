import { sources } from './employer-sources.ts';
import { workdaySites, hasWorkdayId } from './workday-feed.ts';

/**
 * Confirm the vacancy-specific application destination and return how.
 *
 * Some SmartRecruiters forms sit behind a browser challenge. That is never
 * worked around. With `acceptProtectedForm`, a challenge is accepted only after
 * the employer's own apply link redirects to this exact active publication; the
 * default used by hosted sync still requires the form itself to load.
 */
export async function verifyApplicationRoute(
  key,
  posting,
  detail,
  { acceptProtectedForm = false, boardHealth } = {},
) {
  // The Workday feed only keeps postings whose live record says canApply.
  if (Object.hasOwn(workdaySites, key)) {
    const site = workdaySites[key];
    const url = new URL(posting.sourceUrl);
    if (
      url.origin !== 'https://' + site.host + '.myworkdayjobs.com' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !url.pathname.includes('/' + site.site + '/job/') ||
      !hasWorkdayId(url.pathname, posting.id) ||
      posting.applicationUrl !== url.href + '/apply' ||
      detail.inline?.jobReqId !== posting.id ||
      detail.inline?.canApply !== true ||
      detail.inline?.posted !== true
    )
      throw Error('application route');
    const page = await fetch(posting.applicationUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (!page.ok || !/Application Page|workday/i.test(await page.text()))
      throw Error('application check');
    return 'employer record accepts applications';
  }
  const provider = sources[key].provider;
  // A tenant-wide block is never evidence of closure. Limit probes to the
  // current board and discard this flag at the next independent sync.
  if (boardHealth?.paused) throw Error('application checks paused');
  const url = new URL(posting.applicationUrl);
  if (provider === 'pinpoint' || provider === 'teamtailor') {
    // Pinpoint's form may reject HEAD. Confirm the actual vacancy-specific form with GET.
    const response = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) throw Error('application check');
    const html = await response.text();
    const applicationPath =
      provider === 'teamtailor'
        ? url.pathname
        : url.pathname.replace(/\/new$/, '');
    if (
      !/<form[\s>]/i.test(html) ||
      !/type=["']email["']/i.test(html) ||
      !html.includes(applicationPath)
    )
      throw Error('public application form missing');
    return 'application form';
  }
  // Some consulting tracks also advertise cross-programme registration
  // pages. Approve only the actual vacancy's employer-hosted Lever form.
  if (key === 'veeva-consulting') {
    if (
      url.origin !== 'https://jobs.lever.co' ||
      url.pathname !== '/veeva/' + posting.id + '/apply' ||
      url.search ||
      url.hash ||
      url.username ||
      url.password
    )
      throw Error('application route');
    const page = await fetch(url, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (boardHealth && [401, 403, 429].includes(page.status))
      boardHealth.paused = true;
    if (!page.ok) throw Error('application check');
    const html = await page.text();
    if (
      !/<form [^>]*id=["']application-form["']/i.test(html) ||
      !/<input [^>]*name=["']email["']/i.test(html)
    )
      throw Error('public application form missing');
    return 'application form';
  }
  let response = await fetch(url, {
    method: 'HEAD',
    redirect: 'manual',
    signal: AbortSignal.timeout(6000),
  });
  if ([405, 501].includes(response.status)) {
    response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    });
    await response.body?.cancel();
  }
  if (boardHealth && [401, 403, 429].includes(response.status))
    boardHealth.paused = true;
  if (response.ok) return 'application page';
  const redirect = response.headers.get('location');
  // Legacy Greenhouse boards now point to job-boards. Only follow the
  // canonical migration for this exact board, region and requisition.
  if (
    provider === 'greenhouse' &&
    [301, 302, 307, 308].includes(response.status) &&
    redirect &&
    /^boards(?:\.eu)?\.greenhouse\.io$/.test(url.hostname)
  ) {
    const target = new URL(redirect, url);
    if (
      target.origin !== 'https://job-' + url.hostname ||
      target.username ||
      target.password ||
      target.pathname !== url.pathname ||
      target.pathname !== '/' + sources[key].board + '/jobs/' + posting.id ||
      [...target.searchParams].some(
        ([k, v]) => k !== 'gh_jid' || v !== posting.id,
      )
    )
      throw Error('application route');
    const form = await fetch(target, {
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    });
    if (boardHealth && [401, 403, 429].includes(form.status))
      boardHealth.paused = true;
    if (form.ok) {
      const html = await form.text();
      if (html.includes(posting.id) && html.includes('application-form'))
        return 'application form';
    }
    throw Error('application check');
  }
  if (provider === 'smartrecruiters' && response.status === 302 && redirect) {
    const target = new URL(redirect, url);
    const expected =
      '/oneclick-ui/company/' +
      sources[key].board +
      '/publication/' +
      detail.uuid;
    if (
      target.origin === 'https://jobs.smartrecruiters.com' &&
      target.pathname.toLowerCase() === expected.toLowerCase()
    ) {
      const form = await fetch(target, {
        redirect: 'error',
        signal: AbortSignal.timeout(8_000),
      });
      if (boardHealth && [401, 403, 429].includes(form.status))
        boardHealth.paused = true;
      await form.body?.cancel();
      if (form.ok) return 'application form';
      if (acceptProtectedForm && form.status === 403)
        return 'active publication redirect; form protected by browser challenge';
    }
  }
  throw Error('application check');
}
