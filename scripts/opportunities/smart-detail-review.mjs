// Limit automatic review to public English requisitions with explicit degree evidence.
import { healthEvidence } from './health-evidence.mjs';
import { transferableFunction } from '../../lib/opportunities/career-function.ts';
import {
  currentStudyStages,
  earlyCareerEvidence,
  ethicalReview,
} from './eligibility-evidence.mjs';
import { qualificationNotes, workdaySites } from './workday-feed.ts';
import { companies } from '../../data/companies.ts';
import { countryCode } from '../../lib/geography.ts';
import { sources, approveObservation } from './source-pilot.ts';

function plain(html) {
  return String(html ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&#(?:39|x27);/gi, '’')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<\/(?:li|p|div)>/gi, ' • ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(?:nbsp|#xa0|#160);/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// French and German student contracts. A French `stage` or alternance needs a
// current student agreement; Werkstudent and Praktikum adverts still need study evidence.
const europeanInternship =
  /^\s*(?:[A-Z]{2,5}\s*[-–]\s*)?stages?\b|\b(?:stagiaire|alternan(?:ce|te?)|praktik(?:um|ant\w*)|pflichtpraktikum|werkstudent\w*|working student)\b/i;
const europeanTechnicalTitle =
  /ing[eé]nieur|ing[eé]nierie|technicien|d[eé]velopp(?:eur|ement d)|donn[eé]es|\bdata\b|\bIA\b|intelligence artificielle|industriel|num[eé]rique|digital|simulation|mod[eé]lisation|syst[eè]me|a[eé]ronautique|production|supply chain|logisti|maintenance|qualit[eé]|cloud|entwickl|technisch|ingenieur|elektro|maschinenbau|informatik|software|engineering|automati|energie|robot/i;
const nonTechnicalTitle =
  /\b(?:RH|HR|human resources|personal\w*|ressources humaines|relations sociales|communication|graphi(?:c|que)\w*|administrati\w+|commerciale?s?|juridique|marketing|design d.espace|recrutement|communaut[eé]|achats?|vertrieb|einkauf|ausbildung\w*|kompetenz\w*|procurement)\b/i;

export function classifyDetail(
  source,
  observation,
  detail,
  checkedAt,
  { allStages = false } = {},
) {
  const config = sources[source] ?? workdaySites[source];
  const board = config.board;
  const { posting } = observation;
  const provider = config.provider;
  const inline = detail.inline;
  const country =
    inline && posting.triage.countries.length === 1
      ? posting.triage.countries[0]
      : countryCode(detail.location?.country ?? '');
  const permittedLocations =
    inline &&
    provider === 'greenhouse' &&
    posting.triage.countries.length > 1 &&
    posting.location
      .split(/[;•|]|\s+(?:or|\/)\s+/i)
      .every((part) => Boolean(countryCode(part.split(',').at(-1))));
  if (!country && !permittedLocations)
    throw Error('identity, scope or activity');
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
  const european =
    provider === 'workday' && europeanInternship.test(posting.title);
  // Lever keeps eligibility, duties and disclosures in separate sections.
  // A preferred degree cannot establish a route. Later mandatory sections
  // still count even when the employer lists "nice to have" first.
  // Ashby supplies bullet points as plain lines. Flattening them mixes
  // duties and qualifications and can discard the entire degree statement.
  const introduction = plain(
    provider === 'ashby' && typeof inline?.descriptionPlain === 'string'
      ? inline.descriptionPlain.replace(/\n+\s*(?:- )?/g, ' • ')
      : inline
        ? (inline.descriptionPlain ?? inline.content ?? inline.description)
        : sections?.jobDescription?.text,
  );
  const lists =
    provider === 'lever' && Array.isArray(inline?.lists)
      ? inline.lists.map((list) => ({
          label: plain(list.text),
          text: plain(list.content),
        }))
      : [];
  const supplementary =
    provider === 'lever'
      ? plain(inline?.additionalPlain ?? inline?.additional)
      : '';
  const duties = [
    introduction,
    ...lists.flatMap((list) => [list.label, list.text]),
    supplementary,
  ]
    .filter(Boolean)
    .join(' • ');
  const requiredLists = lists.filter(
    (list) =>
      !/\b(?:preferred|nice to have|desirable|bonus|a plus|ideally)\b/i.test(
        list.label,
      ),
  );
  const programmeSection = (list) =>
    /^(?:internship )?program(?:me)? (?:details|overview|information)/i.test(
      list.label,
    );
  const specific = requiredLists
    .filter((list) => !programmeSection(list))
    .map((list) => list.text)
    .join(' • ');
  // Programme boilerplate can advertise every degree level even when this
  // particular vacancy restricts applicants to a single degree.
  const specificLevels = currentStudyStages(specific);
  // Read terse applicant labels only in a mandatory qualifications section.
  const applicantStages = requiredLists
    .filter((list) =>
      /^(?:(?:minimum|required|basic)\s+)?(?:requirements|qualifications)\b/i.test(
        list.label,
      ),
    )
    .flatMap((list) =>
      currentStudyStages(list.text, { requirementList: true }),
    );
  for (const stage of applicantStages)
    if (!specificLevels.includes(stage)) specificLevels.push(stage);
  const allRequirements = lists.length
    ? [
        introduction,
        ...requiredLists
          .filter((list) => !specificLevels.length || !programmeSection(list))
          .map((list) => list.text),
        supplementary,
      ]
        .filter(Boolean)
        .join(' • ')
    : inline
      ? duties
      : plain(sections?.qualifications?.text) || duties;
  // A preferred degree is not an additional entry route. Keep the full text
  // for policy and deadline checks, even when the requirement section is short.
  const qualifications = allRequirements.split(
    /\b(?:preferred(?: qualifications| skills| requirements)?|nice to have|desirable qualifications)\s*:/i,
  )[0];
  const facts = [
    posting.title,
    duties,
    allRequirements,
    plain(sections?.additionalInformation?.text),
  ]
    .join(' ')
    .replace(
      /\bservice in the military,? or any other group protected by\b/gi,
      'protected status under',
    )
    .replace(
      /(?:closing date:\s*)?applications (?:will be|are) open until\s+/gi,
      'Closing date: ',
    )
    .replace(
      /military (?:and veteran )?(?:status|service|experience|environments?|spouses?)/gi,
      '',
    );
  const intakeYears = posting.title.match(/\b20\d{2}\b/g)?.map(Number) ?? [];
  if (
    intakeYears.length &&
    Math.max(...intakeYears) <
      Number(checkedAt.slice(0, 4)) +
        (Number(checkedAt.slice(5, 7)) >= 11 ? 1 : 0)
  )
    throw Error('past intake review');
  const deadlineLabel =
    /(?:applications? deadline|closing date|apply by|applications? (?:are scheduled to )?(?:close|end) on)(?: for applications)?(?: is| are)?\s*[:–-]?\s*/i;
  const explicitDate = facts.match(
    /(?:applications? deadline|closing date|apply by|applications? (?:are scheduled to )?(?:close|end) on)(?: for applications)?(?: is| are)?\s*[:–-]?\s*(?:midnight[,]?\s*)?(\d{1,2})\s*(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})/i,
  );
  // US adverts write the month first.
  const monthFirst = facts.match(
    /(?:applications? deadline|closing date|apply by|applications? (?:are scheduled to )?(?:close|end) on)(?: for applications)?(?: is| are)?\s*[:–-]?\s*(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})/i,
  );
  const structuredDeadline =
    ['pinpoint', 'workday'].includes(provider) &&
    /^\d{4}-\d{2}-\d{2}T/.test(inline?.deadline_at ?? '')
      ? inline.deadline_at.slice(0, 10)
      : undefined;
  const statedDate =
    explicitDate ??
    (monthFirst && [
      monthFirst[0],
      monthFirst[2],
      monthFirst[1],
      monthFirst[3],
    ]);
  const parsedDeadline =
    statedDate &&
    new Date(
      Date.parse(
        statedDate[2] + ' ' + statedDate[1] + ' ' + statedDate[3] + ' UTC',
      ),
    )
      .toISOString()
      .slice(0, 10);
  if (
    parsedDeadline &&
    Number(parsedDeadline.slice(-2)) !== Number(statedDate[1])
  )
    throw Error('deadline review');
  if (
    parsedDeadline &&
    structuredDeadline &&
    parsedDeadline !== structuredDeadline
  )
    throw Error('deadline review');
  const deadline = structuredDeadline ?? parsedDeadline;
  const unresolvedDeadline = facts.replace(
    /\b(?:we )?don['’]t (?:post|publish|list) application deadlines?\b/gi,
    '',
  );
  if (
    deadlineLabel.test(
      unresolvedDeadline.replace(
        /applications? deadline\s*:\s*applications are reviewed on a rolling basis/gi,
        '',
      ),
    ) &&
    !deadline
  )
    throw Error('deadline review');
  if (deadline && deadline < checkedAt.slice(0, 10))
    throw Error('closed deadline');
  if (
    /\b(?:high school|sixth form|school leaver|school pupil)\b/i.test(
      qualifications,
    )
  )
    throw Error('school or mixed route review');
  if (
    /\b(?:AAS|associate[’']?s degree)\b/i.test(qualifications) &&
    !/bachelor|\bBSc?\b|master/i.test(qualifications)
  )
    throw Error('below undergraduate degree level');
  if (
    provider === 'workday' &&
    /\b(?:werkstudent\w*|praktik\w*|stagiaire|alternance|apprenti\w*|stage)\b/i.test(
      posting.title,
    )
  )
    throw Error('translation review');
  if (
    /\b(?:evergreen (?:job|posting|requisition)|potential future opportunities|not (?:an? )?(?:active|current|specific) (?:job|vacancy|opening|position)|future (?:openings|vacancies) only|talent (?:network|community|pipeline))\b/i.test(
      facts,
    )
  )
    throw Error('future intake or talent pool');
  if (
    (duties.match(
      /\b(?:vous|dans|pour|une|les|avec|und|der|die|mit|für|eine?)\b/gi,
    )?.length ?? 0) >= 12
  )
    throw Error('translation review');
  const policy = ethicalReview(posting.title, duties, facts, {
    companyName: config.employer,
    businessUnit:
      detail.department?.label ??
      inline?.categories?.department ??
      inline?.department ??
      inline?.departments?.[0]?.name,
  });
  if (policy) throw Error(policy);
  if (
    /\b(?:talent pool|expression of interest|hiring event|register your interest)\b/i.test(
      facts,
    ) ||
    /\bcareers? fair\b/i.test(posting.title)
  )
    throw Error('policy or intake review');
  if (
    /\b(?:senior|principal|staff engineer|director|head of|lead engineer)\b/i.test(
      posting.title,
    )
  )
    throw Error('experienced role');
  const internship =
    /\bintern(?:ships?|s)?\b|industrial placement|summer placement|sandwich placement|year.in.industry|co-op|placement student|summer analyst|studentship|summer researcher/i.test(
      posting.title,
    ) ||
    europeanInternship.test(posting.title) ||
    /\b(?:this (?:internship|placement) (?:is|offers|will)|employment type[: ]+internship)\b/i.test(
      duties,
    ) ||
    /^(?:intern|internship)$/i.test(
      inline?.employmentType ?? inline?.employment_type ?? '',
    );
  if (/\bpre[ -]?graduate\b/i.test(posting.title))
    throw Error('programme review');
  const graduate =
    // Astera explicitly expands NCG to New College Graduate on this student board.
    // Require the named programme, role-level degree check and technical duties together.
    (source === 'astera-university' &&
      /\bNCG\b/.test(posting.title) &&
      /bachelor|master.s degree|degree in/i.test(qualifications)) ||
    /\bgraduate\b|entry.level|new grad/i.test(posting.title) ||
    (/\b(?:associate|analyst|junior|research assistant)\b/i.test(
      posting.title,
    ) &&
      earlyCareerEvidence.test(qualifications) &&
      /recent graduate|early career|entry.level|0\s*(?:to|–|-)\s*[12] years/i.test(
        qualifications,
      ));
  if (!internship && !graduate) throw Error('programme review');
  const degree =
    /bachelor|\bB\.?Sc\b|\bBS\b|\bBEng\b|master.s degree|degree in|degree programme|degree level|university degree|relevant degree|degree (?:such as|or PhD)|degree.{0,25}(?:computer science|engineering|physics|mathematics)|recent graduate in a STEM field|for graduates from (?:chemical engineering|environmental science)|\b(?:predicted or achieved|minimum)\s+(?:a\s+)?2:2 degree|degree[- ]qualified|degree\/master/i.test(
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
  const study =
    // New additions list every stated stage; linked records keep their stages.
    internship && (allStages || (!enrolled && !postgrad && !masters))
      ? specificLevels.length
        ? specificLevels
        : currentStudyStages(qualifications)
      : [];
  const health =
    country === 'US' && internship && allStages
      ? healthEvidence(source, posting.title, duties, qualifications, checkedAt)
      : undefined;
  if (health?.stages) {
    if (study.some((stage) => !health.stages.includes(stage)))
      throw Error('conflicting degree evidence');
    if (!study.length) study.push(...health.stages);
  }
  // The US posting explicitly asks for a four-year degree in progress.
  // A preference for junior/senior students or an unspecified advanced
  // degree does not establish a separate master's or doctoral route.
  if (
    source === 'langan-environmental' &&
    allStages &&
    internship &&
    country === 'US' &&
    /student actively pursuing a four[- ]year (?:or advanced )?degree in environmental/i.test(
      qualifications,
    ) &&
    !study.includes('Undergraduate')
  )
    study.unshift('Undergraduate');
  if (
    internship &&
    allStages &&
    !study.length &&
    !acceptsDegreeInProgress &&
    !/\b(?:penultimate year|undergraduate|bachelor|BEng|BSc)\b/i.test(
      qualifications,
    )
  )
    throw Error('unspecified study level');
  const completedDoctorate =
    /\b(?:completed|hold|have earned) (?:an? )?(?:ph\.?d|doctorate)|\b(?:ph\.?d|doctorate)(?: degree)? (?:is )?required\b/i.test(
      qualifications,
    );
  if (
    completedDoctorate &&
    (internship ||
      postgrad ||
      /master.s.{0,18}(?:or|and)\s+(?:a\s+)?ph\.?d/i.test(qualifications))
  )
    throw Error('doctoral eligibility review');
  if (
    (!degree &&
      !completedDoctorate &&
      !enrolled &&
      !postgrad &&
      !masters &&
      !study.length &&
      !explicitlyEligible &&
      !acceptsDegreeInProgress) ||
    (internship &&
      !enrolled &&
      !postgrad &&
      !masters &&
      !study.length &&
      !explicitlyEligible &&
      !acceptsDegreeInProgress) ||
    /(?:[3-9]|ten)\+? years (?:of )?(?:professional|work|relevant) experience/i.test(
      qualifications,
    )
  )
    throw Error('qualification review');
  if (
    /\b(?:sales|account executive|recruiter|program(?:me)? management|project management office)\b/i.test(
      posting.title,
    )
  )
    throw Error('commercial role review');
  const pathway = transferableFunction(posting.title, duties);
  const molecularLab =
    /\blab(?:oratory)? intern(?:ship)?\b/i.test(posting.title) &&
    /biolog(?:y|ical)/i.test(qualifications) &&
    /molecular biology|cell culture/i.test(duties);
  const sustainabilityPlacement =
    /sustainability intern/i.test(posting.title) &&
    /environmental science/i.test(qualifications) &&
    /greenhouse gas inventory|energy conservation measures/i.test(duties);
  const titledField = molecularLab
    ? 'Biology'
    : sustainabilityPlacement
      ? 'Environmental / Earth Science'
      : /agronom|crop protection|genomic|plant science|seed (?:physiology|production|research)/i.test(
            posting.title,
          )
        ? 'Biology'
        : /ecolog|environmental (?:scien|permitting)|geolog/i.test(
              posting.title,
            ) ||
            (/environmental/i.test(posting.title) &&
              /environmental science|geology/i.test(qualifications))
          ? 'Environmental / Earth Science'
          : /chem(?:ical|ist)|laboratory|pharmacometrics/i.test(posting.title)
            ? 'Chemistry'
            : /software|information technology|computer science|data scien|data analyst|AI engineer|applied AI|cloud platform|firmware/i.test(
                  posting.title,
                )
              ? 'Computer Science'
              : /engineer|electronics|embedded system|hardware|renewables|manufacturing|semiconductor|product design|mechanical solutions architect|silicon intern|risc-v cpu/i.test(
                    posting.title,
                  )
                ? 'Engineering'
                : undefined;
  const transferableFields = [
    [
      'Chemistry',
      european ? /\b(?:chemistry|chimie|chemie)\b/i : /\bchemistry\b/i,
    ],
    [
      'Engineering',
      european
        ? /\bengineering\b|ing[eé]nieur|ing[eé]nierie|g[eé]nie (?:industriel|m[eé]canique|[eé]lectrique)|m[eé]canique|a[eé]ronautique|maschinenbau|elektrotechnik|raumfahrttechnik/i
        : /\bengineering\b/i,
    ],
    [
      'Computer Science',
      european
        ? /\b(?:computer science|computing|informatique|informatik)\b/i
        : /\b(?:computer science|computing|machine learning|computer vision|artificial intelligence|data science)\b/i,
    ],
    [
      'Mathematics',
      european
        ? /\b(?:mathematics|maths|statistics|math[eé]matiques|statistiques?|mathematik)\b/i
        : /\b(?:mathematics|maths|statistics)\b/i,
    ],
    ['Physics', european ? /\b(?:physics|physique|physik)\b/i : /\bphysics\b/i],
    [
      'Biology',
      /\b(?:biology|life sciences?|neuroscience|biochemistry|biomedical science|immunology|bioinformatics)\b/i,
    ],
  ]
    .filter(([, pattern]) => pattern.test(qualifications))
    .map(([label]) => label);
  // Research titles rarely name a discipline. Use the degrees the advert lists.
  const researchField =
    !titledField &&
    /\b(?:scien(?:ce|tist)s?|analytical development|research(?:er)?|R&D|(?:process|product|drug|assay|formulation) development|pilot plant|bio\w+|mRNA|genom\w+|immunolog\w+|toxicolog\w+|robot\w*|machine learning|deep learning|AI|algorithms?|developer|data|quality|technical operations|technology)\b/i.test(
      posting.title,
    ) &&
    !/\b(?:HR|human resources|marketing|communications?|social media|brand|legal|procurement|talent|commercial|medical affairs|customer)\b/i.test(
      posting.title,
    )
      ? transferableFields[0]
      : undefined;
  const europeanField =
    european &&
    !titledField &&
    !researchField &&
    europeanTechnicalTitle.test(posting.title)
      ? transferableFields[0]
      : undefined;
  if (european && nonTechnicalTitle.test(posting.title))
    throw Error('technical duties review');
  const specialism = [
    [
      'Materials Science',
      /\b(?:materials (?:science|engineering)|metallurg\w*)\b/i,
    ],
    [
      'Biology',
      /\b(?:bioinformatics|cell biology|molecular biology|microbiology)\b/i,
    ],
    ['Physics', /\b(?:photonics|optics|physics)\b/i],
    ['Chemistry', /\b(?:chemistry|electrochem\w+|chemists?)\b/i],
    [
      'Computer Science',
      /\b(?:machine learning|computer vision|artificial intelligence|data engineering)\b/i,
    ],
  ].find(
    ([, pattern]) =>
      pattern.test(posting.title) && pattern.test(qualifications),
  )?.[0];
  const field =
    health?.field ??
    specialism ??
    titledField ??
    researchField ??
    europeanField;
  const broadDegree =
    /\b(?:degree (?:in|from) any (?:subject|discipline)|any degree discipline|all degree disciplines|any (?:subject|discipline)|STEM degree|degree in a STEM)\b/i.test(
      qualifications,
    );
  // Life sciences is also a client sector. Do not treat company copy as a
  // subject requirement. Use the actual education statement for this programme.
  const veevaEducation =
    source === 'veeva-consulting'
      ? requiredLists
          .filter((l) =>
            /looking for|qualifications|requirements/i.test(l.label),
          )
          .map((l) => l.text)
          .join(' ')
      : '';
  const compatibleFields =
    source === 'veeva-consulting' &&
    /any\s+(?:degree|field|major)/i.test(qualifications)
      ? [
          'Chemistry',
          'Engineering',
          'Computer Science',
          'Mathematics',
          'Physics',
          'Biology',
          'Materials Science',
          'Environmental / Earth Science',
        ]
      : veevaEducation &&
          /degree in engineering, computer science/i.test(veevaEducation)
        ? ['Engineering', 'Computer Science']
        : pathway && (transferableFields.length || broadDegree)
          ? transferableFields.length
            ? transferableFields
            : [
                'Chemistry',
                'Engineering',
                'Computer Science',
                'Mathematics',
                'Physics',
                'Biology',
              ]
          : [];
  if (
    (pathway && !compatibleFields.length) ||
    (!pathway &&
      (!field ||
        (!molecularLab &&
          !sustainabilityPlacement &&
          !/design|analy[sz]|model|scientific|engineering|test(?:ing)?|sampling|experiment|field trials|phenotyp|conception|d[eé]velopp|optimis|mod[eé]lis|entwickl|konstru/i.test(
            duties,
          ))))
  )
    throw Error('technical duties review');
  const stage =
    internship && !study.length
      ? (enrolled || explicitlyEligible || acceptsDegreeInProgress) &&
        !masters &&
        !postgrad
        ? 'Undergraduate'
        : postgrad
          ? 'PhD / Doctoral'
          : 'Master’s / Postgraduate'
      : 'Graduate / Early Career';
  const notes =
    inline &&
    (provider === 'workday' || (allStages && qualifications.length > 800))
      ? qualificationNotes(qualifications.replaceAll('•', '\n'))
      : [];
  if (
    allStages &&
    inline &&
    qualifications.length > 800 &&
    !notes.length &&
    !health?.note
  )
    throw Error('degree evidence needs review');
  const review = {
    sourceUrl: vacancy.href,
    applicationUrl: apply.href,
    countries: permittedLocations ? posting.triage.countries : [country],
    educationStages: study.length
      ? study
      : internship &&
          enrolled &&
          /bachelor[’']?s?\s+(?:or|and)\s+master/i.test(qualifications)
        ? ['Undergraduate', 'Master’s / Postgraduate']
        : internship &&
            masters &&
            /master.s\s+or\s+ph\.?d/i.test(qualifications)
          ? ['Master’s / Postgraduate', 'PhD / Doctoral']
          : [stage],
    applicationsOpen: true,
    policyClear: true,
    requiresCompletedDoctorate: completedDoctorate,
    verifiedAt: checkedAt,
    programmeType:
      /industrial placement|sandwich placement|year.in.industry|placement student/i.test(
        posting.title,
      )
        ? 'Industrial placement'
        : internship
          ? 'Internship'
          : 'Graduate role',
    ...(deadline ? { deadline } : {}),
    ...(health?.graduationWindow
      ? { graduationWindow: health.graduationWindow }
      : {}),
    requiredQualifications:
      health?.note ?? (notes.length ? notes.join(' ') : qualifications),
    evidence:
      'Current public employer requisition with role duties and degree requirements.',
  };
  if (
    internship &&
    /\b(?:or (?:a )?recent graduate \(within (?:one|1) year|or (?:have |has )?graduated(?: from such a program)? within the past year)\b/i.test(
      qualifications,
    )
  ) {
    review.educationStages = [
      ...review.educationStages,
      'Graduate / Early Career',
    ];
  }
  const row = approveObservation(
    {
      ...observation,
      posting: {
        ...posting,
        sourceUrl: vacancy.href,
        applicationUrl: apply.href,
        sourcePostedDate:
          detail.releasedDate?.slice(0, 10) ??
          inline?.first_published?.slice(0, 10) ??
          inline?.published_on ??
          inline?.publishedAt?.slice(0, 10) ??
          posting.sourcePostedDate,
      },
    },
    review,
    checkedAt,
  );
  const company = config.employer;
  const industry =
    source === 'toyota-research' &&
    /\b(?:electrochemical|molecules and materials)\b/i.test(posting.title)
      ? 'Advanced Materials'
      : ({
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
        companies.find((entry) => entry.name === company)?.industries[0]);
  if (!industry) throw Error('employer industry review');
  // A permitting placement may be in sustainability but only accept
  // engineering degrees. Keep the degree filter distinct from the function.
  const langanFields =
    source === 'langan-environmental'
      ? [
          ...(/(?:environmental|chemical|civil) engineering/i.test(
            qualifications,
          )
            ? ['Engineering']
            : []),
          ...(/environmental science|geology/i.test(qualifications)
            ? ['Environmental / Earth Science']
            : []),
        ]
      : [];
  if (source === 'langan-environmental' && !langanFields.length)
    throw Error('environmental degree review');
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
      (pathway?.name ?? field).toLowerCase() +
      ' opportunity.',
    industries: [industry],
    ...(/^(?:Hybrid|Remote|On-site)$/i.test(inline?.workplaceType ?? '')
      ? {
          workFormat: {
            hybrid: 'Hybrid',
            remote: 'Remote',
            'on-site': 'On-site',
          }[inline.workplaceType.toLowerCase()],
        }
      : {}),
    stemFields: langanFields.length
      ? langanFields
      : pathway
        ? compatibleFields
        : !specialism && (researchField ?? europeanField)
          ? transferableFields.slice(0, 3)
          : [field],
    roleFamily: health?.family ?? pathway?.name,
    policyReason:
      'Role-specific responsibilities and qualifications passed technical and excluded-industry checks.',
    applicationEvidence:
      'Active public vacancy and matching employer application destination on ' +
      provider +
      '.',
  };
  return { row, copy };
}
