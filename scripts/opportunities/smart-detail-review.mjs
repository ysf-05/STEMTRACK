// Limit automatic review to public English requisitions with explicit degree evidence.
import { companies } from '../../data/companies.ts';
import { countryCode } from '../../lib/geography.ts';
import { sources, approveObservation } from './source-pilot.ts';

function plain(html) {
  return String(html ?? '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:nbsp|#xa0|#160);/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export function classifyDetail(source, observation, detail, checkedAt) {
  const board = sources[source].board;
  const { posting } = observation;
  const provider = sources[source].provider;
  const inline = detail.inline;
  const country =
    inline && posting.triage.countries.length === 1
      ? posting.triage.countries[0]
      : countryCode(detail.location?.country ?? '');
  if (!country) throw Error('identity, scope or activity');
  if (
    !inline &&
    (!/^en(?:-|$)/i.test(detail.language?.code ?? '') ||
      detail.visibility !== 'PUBLIC' ||
      detail.active !== true ||
      !detail.defaultJobAd ||
      detail.id !== posting.id ||
      detail.company?.identifier?.toLowerCase() !== board.toLowerCase() ||
      detail.name.trim() !== posting.title)
  )
    throw Error('identity, scope or activity');
  const vacancy = new URL(inline ? posting.sourceUrl : detail.postingUrl);
  const apply = new URL(
    inline ? (posting.applicationUrl ?? posting.sourceUrl) : detail.applyUrl,
  );
  if (
    !inline &&
    (vacancy.origin !== 'https://jobs.smartrecruiters.com' ||
      apply.origin !== vacancy.origin ||
      apply.pathname !== vacancy.pathname ||
      !vacancy.pathname
        .toLowerCase()
        .startsWith('/' + board.toLowerCase() + '/' + posting.id + '-'))
  )
    throw Error('application route');
  const sections = detail.jobAd?.sections;
  const duties = plain(
    inline
      ? (inline.descriptionPlain ?? inline.content ?? inline.description)
      : sections.jobDescription?.text,
  );
  // Embedded feeds include requirements in the same body as responsibilities.
  const qualifications = inline
    ? duties
    : plain(sections.qualifications?.text) || duties;
  const facts = [
    posting.title,
    duties,
    qualifications,
    plain(sections?.additionalInformation?.text),
  ]
    .join(' ')
    .replace(/military (?:and veteran )?status/gi, '');
  const deadlineLabel =
    /(?:applications? deadline|closing date|apply by)\s*[:–-]?\s*/i;
  const explicitDate = facts.match(
    /(?:applications? deadline|closing date|apply by)\s*[:–-]?\s*(?:midnight[,]?\s*)?(\d{1,2})\s*(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})/i,
  );
  const deadline =
    explicitDate &&
    new Date(
      Date.parse(
        explicitDate[2] +
          ' ' +
          explicitDate[1] +
          ' ' +
          explicitDate[3] +
          ' UTC',
      ),
    )
      .toISOString()
      .slice(0, 10);
  if (deadline && Number(deadline.slice(-2)) !== Number(explicitDate[1]))
    throw Error('deadline review');
  if (deadlineLabel.test(facts) && !deadline) throw Error('deadline review');
  if (deadline && deadline < checkedAt.slice(0, 10))
    throw Error('closed deadline');
  if (
    /weapon|missile|munitions|defen[cs]e|military|gambling|betting|distill(?:ery|ing)|brewery|alcohol|trading|investment bank|\blending\b|credit risk|hedge fund|asset management|portfolio management|private equity|fixed income|interest.rate|talent pool|expression of interest|hiring event|register your interest/i.test(
      facts,
    )
  )
    throw Error('policy or intake review');
  const internship =
    /\bintern(?:ships?|s)?\b|industrial placement|year.in.industry|co-op/i.test(
      posting.title,
    );
  if (/\bpre[ -]?graduate\b/i.test(posting.title))
    throw Error('programme review');
  const graduate = /\bgraduate\b|entry.level|new grad/i.test(posting.title);
  if (!internship && !graduate) throw Error('programme review');
  const degree =
    /bachelor|\bB\.?Sc\b|\bBS\b|\bBEng\b|master.s degree|degree in|degree programme|degree level|university degree|relevant degree|degree (?:such as|or PhD)|degree.{0,25}(?:computer science|engineering|physics|mathematics)/i.test(
      qualifications,
    );
  const explicitlyEligible =
    ['sharkninja', 'cambridge-consultants', 'edf-uk'].includes(source) &&
    internship &&
    /(?:current(?:ly)? (?:pursuing|studying towards)|undertaking) (?:a |an )?(?:relevant )?degree (?:in|such as)/i.test(
      qualifications,
    );
  const acceptsDegreeInProgress =
    internship &&
    /(?:have achieved,? or be expecting to achieve|studying towards,? or have already achieved|on track to achieve,? or have already achieved)[^.]{0,70}(?:bachelor|undergraduate)/i.test(
      qualifications,
    );
  const enrolled =
    /(?:pursu\w*|enrol\w*|studying|working toward)[^.]{0,95}(?:bachelor|undergraduate|BEng|BSc)|undergraduate student|\bpenultimate year\b|taking a (?:year.long|12.month) placement as part of (?:your|their) degree|(?:penultimate|second|third) year of (?:your |a )?(?:university|degree)|studying (?:towards|for) (?:a |an )?(?:relevant )?degree|currently studying (?:a |an )?(?:STEM|engineering) degree|on track (?:to achieve|for).{0,45}(?:bachelor|undergraduate|BEng|BSc)/i.test(
      qualifications,
    );
  const postgrad =
    /\b(?:pursuing|enrolled in|studying for|currently undertaking)\s+(?:an?\s+)?(?:ph\.?d|doctor(?:al|ate))/i.test(
      qualifications,
    );
  const masters =
    /\b(?:pursuing|enrolled in|studying for)\s+(?:an?\s+)?master|master studies in the field|currently studying (?:towards|for) (?:an? )?MEng/i.test(
      qualifications,
    );
  if (
    (!degree &&
      !enrolled &&
      !postgrad &&
      !masters &&
      !explicitlyEligible &&
      !acceptsDegreeInProgress) ||
    (internship &&
      !enrolled &&
      !postgrad &&
      !masters &&
      !explicitlyEligible &&
      !acceptsDegreeInProgress) ||
    /(?:[3-9]|ten)\+? years (?:of )?(?:professional|work|relevant) experience/i.test(
      qualifications,
    )
  )
    throw Error('qualification review');
  if (/\bsales\b/i.test(posting.title)) throw Error('commercial role review');
  const field =
    /agronom|crop protection|genomic|plant science|seed (?:physiology|production|research)/i.test(
      posting.title,
    )
      ? 'Biology'
      : /ecolog|environmental scient|geolog/i.test(posting.title)
        ? 'Environmental / Earth Science'
        : /chem(?:ical|ist)|laboratory|pharmacometrics/i.test(posting.title)
          ? 'Chemistry'
          : /software|computer science|data scien|data analyst|AI engineering|cloud platform|firmware/i.test(
                posting.title,
              )
            ? 'Computer Science'
            : /engineer|electronics|hardware|renewables|manufacturing|semiconductor|product design/i.test(
                  posting.title,
                )
              ? 'Engineering'
              : undefined;
  if (
    !field ||
    !/design|analy[sz]|model|scientific|engineering|test(?:ing)?|sampling|experiment|field trials|phenotyp/i.test(
      duties,
    )
  )
    throw Error('technical duties review');
  const stage = internship
    ? (enrolled || explicitlyEligible || acceptsDegreeInProgress) &&
      !masters &&
      !postgrad
      ? 'Undergraduate'
      : postgrad
        ? 'PhD / Doctoral'
        : 'Master’s / Postgraduate'
    : 'Graduate / Early Career';
  const review = {
    sourceUrl: vacancy.href,
    applicationUrl: apply.href,
    countries: [country],
    educationStages:
      internship && masters && /master.s\s+or\s+ph\.?d/i.test(qualifications)
        ? ['Master’s / Postgraduate', 'PhD / Doctoral']
        : [stage],
    applicationsOpen: true,
    policyClear: true,
    requiresCompletedDoctorate: false,
    verifiedAt: checkedAt,
    programmeType: /industrial placement|year.in.industry/i.test(posting.title)
      ? 'Industrial placement'
      : internship
        ? 'Internship'
        : 'Graduate role',
    ...(deadline ? { deadline } : {}),
    requiredQualifications: qualifications,
    evidence:
      'Current public employer requisition with technical duties and degree requirements.',
  };
  const row = approveObservation(
    {
      ...observation,
      posting: {
        ...posting,
        sourceUrl: vacancy.href,
        applicationUrl: apply.href,
      },
    },
    review,
    checkedAt,
  );
  const company = sources[source].employer;
  const industry =
    {
      oxa: 'Technology',
      elevenlabs: 'Technology',
      synthesia: 'Technology',
      dexory: 'Technology',
      'octopus-energy': 'Energy',
      recursion: 'Biotechnology',
      hiverge: 'Technology',
      causaly: 'Biotechnology',
      riverlane: 'Semiconductors',
      deepmind: 'Technology',
      wayve: 'Technology',
      'cambridge-consultants': 'Consulting',
      isomorphic: 'Pharmaceuticals',
      hiya: 'Technology',
      light: 'Technology',
      redgate: 'Technology',
      olix: 'Semiconductors',
      sharkninja: 'Technology',
      graphcore: 'Semiconductors',
      'graphcore-early': 'Semiconductors',
      egis: 'Consulting',
      'edf-uk': 'Energy',
      'pa-consulting': 'Consulting',
      asml: 'Semiconductors',
      sopra: 'Technology',
      lonza: 'Biotechnology',
      syngenta: 'Biotechnology',
      agilent: 'Healthcare / MedTech',
      statkraft: 'Energy',
      intuitive: 'Healthcare / MedTech',
      servicenow: 'Technology',
      segula: 'Consulting',
      alten: 'Consulting',
      idiada: 'Technology',
      utac: 'Technology',
      ornl: 'Energy',
      ukaea: 'Energy',
      arista: 'Technology',
      abbvie: 'Pharmaceuticals',
      cricut: 'Technology',
      biogen: 'Biotechnology',
      qad: 'Technology',
      microchip: 'Semiconductors',
      solidigm: 'Semiconductors',
      enviri: 'Climate & Sustainability',
      canam: 'Advanced Materials',
      lgc: 'Biotechnology',
      itw: 'Technology',
      avery: 'Advanced Materials',
      coffman: 'Consulting',
      afry: 'Consulting',
      denso: 'Technology',
      tsp: 'Consulting',
      vvb: 'Consulting',
      vantage: 'Chemicals',
      bluescope: 'Advanced Materials',
      turner: 'Consulting',
      sgs: 'Consulting',
      veolia: 'Climate & Sustainability',
      continental: 'Technology',
      renesas: 'Semiconductors',
      bosch: 'Technology',
      aecom: 'Consulting',
      ramboll: 'Consulting',
      assystem: 'Energy',
      wd: 'Technology',
      eurofins: 'Chemicals',
    }[source] ??
    companies.find((entry) => entry.name === company)?.industries[0];
  if (!industry) throw Error('employer industry review');
  const copy = {
    summary:
      posting.title +
      ' with ' +
      company +
      ' in ' +
      (detail.location?.fullLocation ?? posting.location) +
      '.',
    description:
      'See the employer’s full role description and the qualifications below for this ' +
      field.toLowerCase() +
      ' opportunity.',
    industries: [industry],
    stemFields: [field],
    policyReason:
      'Role-specific responsibilities and qualifications passed technical and excluded-industry checks.',
    applicationEvidence:
      'Active public vacancy and matching employer application destination on ' +
      provider +
      '.',
  };
  return { row, copy };
}
