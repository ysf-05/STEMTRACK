/**
 * Single editorial gate for finance and the previously agreed exclusions.
 *
 * Used by ingestion (source triage, detail review) and by active discovery
 * (`isCurrentPublicOpportunity`). Saved links still resolve through
 * `isPublicOpportunity`, so an excluded record leaves browsing without breaking
 * anyone's saves.
 *
 * Titles, business units and employer names decide on a single match. Body text
 * needs an anchored team or client statement, or two separate finance duties, so
 * benefits, equal-opportunity copy and customer lists do not drop STEM roles.
 */
export type EditorialExclusion =
  | 'finance-employer'
  | 'finance-role'
  | 'finance-duties'
  | 'excluded-activity';

export interface EditorialSubject {
  title: string;
  companyName?: string;
  businessUnit?: string;
  roleFamily?: string;
  summary?: string;
  description?: string;
  programmeDetails?: readonly string[];
  eligibilityNotes?: readonly string[];
}

// Words that identify a financial employer when they appear in its own name.
const financeEmployerName =
  /\b(?:bank(?:ing|ers)?|banque|bancorp|insurance|assurances?|reinsurance|versicherung(?:en)?|building society|credit union|asset management|wealth management|investment (?:management|partners|group)|investments|capital (?:markets|management|partners|group)|hedge fund|private equity|venture capital|securities|stock exchange|financial(?: services| group)?|finance|fintech|mortgages?|payments|pension(?:s| fund))\b/i;
const financeEmployers =
  /^(?:the )?(?:hsbc|barclays|lloyds(?: banking)?|natwest|santander|standard chartered|j\.?p\.? ?morgan(?: chase)?|goldman sachs|morgan stanley|citi(?:group|bank)?|ubs|bnp paribas|soci[eé]t[eé] g[eé]n[eé]rale|cr[eé]dit agricole|natixis|deutsche b[oö]rse|commerzbank|kfw|allianz|axa|aviva|zurich|swiss re|munich re|legal & general|prudential|aig|chubb|generali|admiral|direct line|lloyd'?s of london|lloyd'?s|aon|marsh(?: mclennan)?|willis towers watson|wtw|capital one|american express|amex|visa|mastercard|paypal|stripe|square|block|adyen|klarna|revolut|monzo|starling|wise|n26|trade republic|plaid|brex|ramp|affirm|robinhood|coinbase|binance|kraken|ripple|blockchain\.com|sofi|chime|checkout\.com|gocardless|clearscore|zopa|oaknorth|marqeta|tabby|tamara|tala|blackrock|vanguard|fidelity(?: investments| international)?|schroders|man group|state street|bny(?: mellon)?|northern trust|pimco|blackstone|kkr|carlyle|apollo|citadel(?: securities)?|jane street|two sigma|d\.? ?e\.? ?shaw|optiver|imc(?: trading)?|flow traders|jump trading|hudson river trading|xtx(?: markets)?|g-research|qube research(?: & technologies)?|qrt|marshall wace|winton|point72|millennium|bridgewater|drw|akuna(?: capital)?|susquehanna|sig|virtu|bloomberg|lseg|london stock exchange group|nasdaq|cme group|euronext|moody'?s|s&p global|msci|factset|morningstar|fis|fiserv|temenos|finastra|murex|equifax|experian|transunion|royal bank of canada|rbc|td|scotiabank|bmo|cibc|manulife|sun life|intact|mubadala|adia|adq|public investment fund|pif|al rajhi|emirates nbd|fab|mashreq|adcb|light)(?:,?(?: &)? (?:inc|uk|llc|ltd|limited|plc|group|bank|se|sa|ag|nv|co))?\.?$/i;
// Not financial institutions, despite the vocabulary.
const employerExceptions =
  /\b(?:blood|bio|seed|gene|food|tissue|data) ?bank\b/i;

// Scientific and engineering senses are removed before title and duty checks.
const technicalSenses =
  /\b(?:(?:carbon|emissions?|ghg|greenhouse gas|water|energy|environmental|mass|material|nuclear material|resource) account(?:ing|ancy)|(?:energy|quality|safety|environmental|technical|site|clinical|gcp|gmp|ghg|security|cyber ?security|supplier|process|waste|accessibility|biodiversity|road safety|iso) audit(?:s|or|ors|ing)?|audits? (?:&|and) inspections?|inspections? (?:&|and) audits?|(?:blood|bio|tissue|cell|seed|gene|sample|battery|capacitor|filter|power|river|memory|test) ?bank(?:s|ing)?|bank (?:erosion|stabili[sz]ation|protection)|embankments?|(?:infrastructure|physical|water|rail|highways?|bridge|track|digital|software|it|hardware|utility|network|plant|engineering) asset management|asset management (?:engineer(?:ing)?|plan(?:s|ning)?)|(?:payload|data|sensor|image) (?:trading|insurance)|trade[- ]offs?|trading off|quality assurance|insurance of quality|carbon trading scheme|(?:motor|memory|flight|temperature|logic|robot|network|micro|embedded|game|interface|power|storage|traffic|air traffic) ?controllers?|economic geology)\b/gi;
// Pay, benefits, security and legal text describe the employer, not the work.
const incidentalText =
  /\b(?:(?:private |comprehensive |competitive |group |supplemental )?(?:medical|health(?:care)?|dental|vision|life|disability|travel|accident|income protection|critical illness|pet|liability|unemployment|national|social)(?:[,/ &]+(?:and |or )?(?:medical|health|dental|vision|life|disability|travel|accident))* (?:insurance|assurance)|insurance (?:benefits?|premiums?|coverage|plans?|cover)|financial (?:security|well-?being|wellness|support|assistance|aid|benefits?|future|stability|reward|compensation|and commercial implications)|(?:bank|public) holidays?|equal opportunity[^.]*|banking (?:details|information)|bank (?:account|details)|tax(?:es|able)? (?:relief|efficient|free|withholding)|tax-(?:efficient|free|advantaged)|(?:employee )?(?:stock|share) (?:purchase|options?) plans?)\b/gi;

const financeRole =
  /\b(?:financ(?:e|es|ial|ing|ier)s?|finanz\w*|financi[eè]re?s?|fintech|fp&a|accountan(?:t|ts|cy)|accounting|accounts (?:payable|receivable|assistant)|bookkeep\w*|buchhaltung|rechnungswesen|comptab\w+|contr[oô]le de gestion|contr[oô]leur de gestion|tr[eé]sorerie|controlling|(?:business|plant|cost|group) controller|audit(?:s|or|ors|ing)?|wirtschaftspr[uü]f\w*|tax(?:es|ation)?|steuerberat\w*|treasury|actuar\w+|payroll|bank(?:s|ing|er|ers)?|banque|insurance|versicherung\w*|reinsurance|underwrit\w+|claims (?:analyst|handler|adjuster)|invest(?:ment|ments|or|ors|ing)|private equity|venture capital|hedge funds?|asset management|portfolio (?:management|manager|analyst)|wealth|mortgages?|lending|loans?|credit (?:risk|analyst|analysis|control|controller|products?)|fixed income|interest.rate|capital markets|equit(?:y|ies) (?:research|trading|derivatives)|derivatives (?:trading|pricing)|(?:algorithmic |power |energy |commodity |commodities |equity |market )?trad(?:er|ers|ing)|quant(?:s|itative)? (?:trad\w+|research(?:er)?|developer|strateg\w+|finance|risk|analyst)|(?:mergers? (?:and|&) acquisitions?|m&a)|payments?|billing|cryptocurrenc(?:y|ies)|anti.money laundering|aml|kyc)\b/i;

// Anchored: the posting says the job itself sits in finance or serves it.
const anchoredFinance =
  /\b(?:(?:join(?:ing)?|within|part of|sits? in|based in|embedded in|member of|work(?:ing)? in)\s+(?:our|the|a)\s+(?:[\w&'’-]+\s+){0,2}(?:finance|financial services|treasury|accounting|tax|audit|banking|payments|trading|insurance|investments?|capital markets)\s+(?:team|department|function|practice|division|organi[sz]ation|group|business|unit|desk)|(?:clients?|customers?) (?:are|is|include) (?:[\w-]+\s+){0,3}(?:banks?|insurers?|hedge funds?|asset managers?|financial institutions?)|(?:career|careers|experience) in (?:[\w,-]+\s+){0,5}(?:finance|accounting|accountancy|auditing|banking|insurance)|(?:exclusively|primarily|specifically|dedicated) (?:for|to|on|with|serving|supporting) (?:[\w-]+\s+){0,3}(?:financial services|banking|insurance|capital markets|financial institutions))\b/i;
// Unanchored duty vocabulary counts only when at least two different terms occur.
const financeDuties =
  /\b(?:financial (?:model+ing|reporting|statements?|planning|analysis|forecast(?:s|ing)?|markets?|instruments?|products?|risk|controls?|accounting|crime)|(?:trading|payments?|lending|banking|insurance) (?:platforms?|systems?|products?|software|desks?|infrastructure|engines?|strategies)|investment (?:bank(?:s|ing)?|strateg(?:y|ies)|research|portfolios?|decisions)|capital markets|hedge funds?|private equity|asset managers?|accounts (?:payable|receivable)|general ledger|month[- ]end clos(?:e|ing)|balance sheets?|underwriting|actuarial|credit risk|loan portfolios?|statutory accounts|tax returns?)\b/gi;

// Prior owner policy: weapons, gambling, alcohol production and similar.
const excludedActivity =
  /\b(?:weapons?(?: systems?| development| manufacturing| engineering)?|munitions?|ammunition|missiles?|warheads?|arms manufacturing|gambling|(?:sports )?betting|casinos?|igaming|brewing|brewer(?:y|ies)|distiller(?:y|ies)|alcohol(?:ic)? (?:beverages?|production|sales)|pornograph\w*|adult entertainment|recreational cannabis)\b/i;
const interestBasedFinance =
  /\b(?:investment banking|interest.based lending|fixed income|mortgage lending|quantitative trad(?:ing|er))\b/i;

function readable(value: string) {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&(?:nbsp|#xa0|#160);/gi, ' ')
    .replace(/&(?:#39|rsquo);/g, '’')
    .replace(/\s+/g, ' ');
}

export function isFinanceEmployer(name: string): boolean {
  const employer = name.trim();
  return (
    !employerExceptions.test(employer) &&
    (financeEmployers.test(employer) || financeEmployerName.test(employer))
  );
}

/** Finance job titles, business units and role families. */
export function isFinanceRole(label: string): boolean {
  return financeRole.test(readable(label).replace(technicalSenses, ' '));
}

/** Finance work in body copy, ignoring benefits and passing customer lists. */
export function hasFinanceDuties(text: string): boolean {
  const work = readable(text)
    .replace(incidentalText, ' ')
    .replace(technicalSenses, ' ');
  if (anchoredFinance.test(work) || interestBasedFinance.test(work))
    return true;
  const terms = new Set(
    [...work.matchAll(financeDuties)].map((match) =>
      match[0].toLowerCase().replace(/s$/, ''),
    ),
  );
  return terms.size > 1;
}

export function editorialExclusion(
  item: EditorialSubject,
): EditorialExclusion | null {
  if (
    /\b(?:palantir|anduril|lockheed martin|northrop grumman|raytheon|bae systems|general dynamics|rheinmetall|defen[cs]e)\b/i.test(
      item.companyName ?? '',
    ) ||
    /\b(?:palantir|defen[cs]e|military)\b/i.test(
      [item.title, item.businessUnit, item.roleFamily].join(' '),
    )
  )
    return 'excluded-activity';
  if (item.companyName && isFinanceEmployer(item.companyName))
    return 'finance-employer';
  const labels = [item.title, item.businessUnit, item.roleFamily].filter(
    (value): value is string => Boolean(value),
  );
  if (labels.some(isFinanceRole)) return 'finance-role';
  const duties = [
    item.summary,
    item.description,
    ...(item.programmeDetails ?? []),
  ]
    .filter(Boolean)
    .join('. ');
  if (
    labels.some((label) => excludedActivity.test(label)) ||
    excludedActivity.test(readable(duties))
  )
    return 'excluded-activity';
  return hasFinanceDuties([duties, ...(item.eligibilityNotes ?? [])].join('. '))
    ? 'finance-duties'
    : null;
}

// Snapshot records are immutable per request; keep repeated list filters cheap.
const decisions = new WeakMap<object, boolean>();

/** Finance and other excluded work never appears in active discovery. */
export function isEditoriallyExcluded(item: EditorialSubject): boolean {
  let excluded = decisions.get(item);
  if (excluded === undefined) {
    excluded = editorialExclusion(item) !== null;
    decisions.set(item, excluded);
  }
  return excluded;
}
