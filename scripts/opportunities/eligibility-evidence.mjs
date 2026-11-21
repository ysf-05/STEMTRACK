export const earlyCareerTitle =
  /\b(?:intern(?:ship)?s?|industrial placement|placement student|studentship|graduate|entry.level|co.op|fellowship|junior|summer analyst|summer researcher|research assistant|year.in.industry)\b/i;
export const earlyCareerEvidence =
  /\b(?:this (?:internship|placement) (?:is|offers|will)|currently (?:enrolled|pursuing|studying)|recent graduates? (?:are|with)|(?:internship|placement) (?:programme|program)|0\s*(?:to|–|-)\s*[12] years of experience)\b/i;

export function ethicalReview(title, duties, facts) {
  const explicit =
    /\b(?:weapons?(?: systems?| development| manufacturing)?|munitions|missiles?|investment banking|interest.based lending|fixed income|mortgage lending|quantitative trad(?:ing|er)|sports betting|gambling|alcohol(?:ic beverage)? production|pornograph\w*|recreational cannabis)\b/i;
  if (explicit.test(title) || explicit.test(duties)) return 'excluded activity';
  const ambiguous =
    /\b(?:defen[cs]e|military|distiller(?:y|ies)|brewer(?:y|ies)|alcohol|intoxicants?|trading|investment bank|credit risk|hedge fund|asset management|portfolio management|private equity|interest.rate|cannabis|adult entertainment)\b/i;
  if (
    explicit.test(facts) ||
    ambiguous.test(facts.replace(/\bmilitary (?:and veteran )?status\b/gi, ''))
  )
    return 'policy or intake review';
  return null;
}
