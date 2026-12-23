import { editorialExclusion } from '../../lib/opportunities/editorial-exclusions.ts';

export const earlyCareerTitle =
  /\b(?:intern(?:ship)?s?|industrial placement|placement student|studentship|graduate|new grad|entry.level|co.op|fellowship|junior|summer analyst|summer researcher|research assistant|year.in.industry)\b/i;
export const earlyCareerEvidence =
  /\b(?:this (?:internship|placement) (?:is|offers|will)|currently (?:enrolled|pursuing|studying)|recent graduates? (?:are|with)|(?:internship|placement) (?:programme|program)|0\s*(?:to|–|-)\s*[12] years of experience)\b/i;

export function ethicalReview(title, duties, facts, context = {}) {
  // Same gate as active discovery: finance employers, roles and duties.
  const editorial = editorialExclusion({
    ...context,
    title,
    description: duties,
  });
  if (editorial)
    return editorial === 'excluded-activity' ? 'excluded activity' : editorial;
  const explicit =
    /\b(?:weapons?(?: systems?| development| manufacturing)?|munitions|missiles?|investment banking|interest.based lending|fixed income|mortgage lending|quantitative trad(?:ing|er)|sports betting|gambling|alcohol(?:ic beverage)? production|pornograph\w*|recreational cannabis)\b/i;
  if (
    explicit.test(title) ||
    explicit.test(duties) ||
    explicit.test(context.companyName ?? '')
  )
    return 'excluded activity';
  const ambiguous =
    /\b(?:defen[cs]e|military|d[eé]fense (?:et|and)|armement|militaires?|r[uü]stung\w*|verteidigung\w*|milit[aä]r\w*|distiller(?:y|ies)|brewer(?:y|ies)|alcohol|intoxicants?|trading|investment bank|credit risk|hedge fund|asset management|portfolio management|private equity|interest.rate|cannabis|adult entertainment)\b/i;
  if (
    explicit.test(facts) ||
    ambiguous.test(facts.replace(/\bmilitary(?: (?:and )?veteran|\/veteran)? status\b/gi, ''))
  )
    return 'policy or intake review';
  return null;
}

const studying =
  /\b(?:current(?:ly)?(?: an?)?(?: \w+[- ]year)? (?:student|undergraduate|enrol\w*|pursuing|studying|completing|working towards?)|(?:must be|are|be) (?:\w+ )?(?:enrolled|pursuing|studying)|enrol(?:l?ed|l?ment) (?:in|at|as)|pursuing|studying|working (?:as )?towards?|seeking an?|level students?|students? (?:majoring|studying|enrolled|pursuing)|(?:rising|sophomore|junior|senior) (?:junior|senior|standing|class))\b/i;

/**
 * Stages named in the same statement as current study. A degree mentioned
 * elsewhere, or one already completed, is not evidence that students can apply.
 */
export function currentStudyStages(text, { requirementList = false } = {}) {
  const stages = new Set();
  for (const statement of text.split(
    /[;•·▪]|(?<!\b(?:Ph|B|M|e\.g|i\.e|incl|etc))\.\s+(?=[A-Z])/,
  )) {
    // Explicit applicant wording can omit "pursuing". "Work with PhD
    // students" alone is a description of colleagues, not eligibility.
    const applicant = statement.match(
      /\b(?:you are|we seek|we are (?:seeking|looking for)|must be)\s*[:\-–—]?\s*(?:an?\s+)?(?:current\s+)?(?:Ph\.?D|doctoral|master[’']?s?|undergraduate)\s+students?\b|\b(?:M\.?S\.?|master[’']?s?|Ph\.?D|doctoral|undergraduate)\b[^.;•]{0,65}\bstudents?\b[^.;•]{0,85}\b(?:encouraged|eligible|welcome) to apply\b/i,
    );
    // In a requirements list, a standalone "Ph.D. student" describes
    // applicants. A mention in narrative, duties or a bonus list does not.
    const requirement =
      requirementList &&
      statement
        .trim()
        .match(
          /^(?:current(?:ly)?\s+)?(?:Ph\.?D\.?|doctoral|master[’']?s|M\.?S\.?)(?:\s+or\s+(?:M\.?S\.?|Ph\.?D\.?))?\s+(?:student|candidate)\b(?!\s+(?:mentoring|supervision|experience))/i,
        );
    const match = statement.match(studying) ?? applicant ?? requirement;
    if (!match) continue;
    const scope = statement.slice(
      Math.max(0, match.index - 60),
      match.index + 220,
    );

    if (
      /\b(?:bachelor|undergraduate|B\.?S\.?c?\b|BEng\b|B\.?A\b|sophomore|rising (?:junior|senior)|(?:junior|senior) (?:standing|class))/i.test(
        scope,
      )
    )
      stages.add('Undergraduate');
    if (
      /\ball levels (?:of schooling )?from bachelor[’']?s?(?: degree)? to Ph\.?D\b/i.test(
        scope,
      )
    )
      stages.add('Master’s / Postgraduate');
    if (/\b(?:master(?:[’']?s)?\b|M\.?Sc?\b|MEng\b)/i.test(scope))
      stages.add('Master’s / Postgraduate');
    if (/\b(?:ph\.?\s?d|doctora(?:l|te))\b/i.test(scope))
      stages.add('PhD / Doctoral');
  }
  // French and German adverts. These level terms describe the student sought.
  const french =
    /\b(?:[eé]tudiant\w*|dipl[oô]me|formation|[eé]cole d.ing[eé]nieurs?|cursus|bac ?\+ ?\d)/i.test(
      text,
    );
  if (
    french &&
    /bac ?\+ ?[45]|\bmaster ?[12]?\b|[eé]cole d.ing[eé]nieurs?|\bM[12]\b/i.test(
      text,
    )
  )
    stages.add('Master’s / Postgraduate');
  if (french && /bac ?\+ ?[23]|\blicence\b|\bbachelor\b/i.test(text))
    stages.add('Undergraduate');
  if (french && /\bBUT\b/.test(text)) stages.add('Undergraduate');
  const german = text.match(
    /(?:studierende\w*|immatrikuliert\w*|eingeschrieben\w*|laufendes|studium|studiengang)[^.]{0,160}/i,
  )?.[0];
  if (german) {
    if (/master/i.test(german)) stages.add('Master’s / Postgraduate');
    if (/bachelor/i.test(german)) stages.add('Undergraduate');
  }
  return ['Undergraduate', 'Master’s / Postgraduate', 'PhD / Doctoral'].filter(
    (stage) => stages.has(stage),
  );
}
