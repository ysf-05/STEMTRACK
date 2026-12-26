// Evidence for short US applicant statements in health placements. This
// supplements the common review gates, never approves a vacancy on its own.
// A role family describes duties. A field is used only with subject evidence.
export function healthEvidence(
  source,
  title,
  duties,
  qualifications,
  checkedAt,
) {
  const requirements = qualifications.replace(/[•\s]+/g, ' ');
  if (
    source === 'precision-aq' &&
    /^medical writing intern\b/i.test(title) &&
    /evaluating scientific literature/i.test(duties)
  ) {
    const window = requirements.match(
      /\brequired experience\s*:?\s*PhD or PharmD candidates expected to graduate by ((?:January|February|March|April|May|June|July|August|September|October|November|December) 20\d{2})\b/i,
    );
    if (!window) return;
    const end = new Date('1 ' + window[1] + ' UTC');
    end.setUTCMonth(end.getUTCMonth() + 1);
    if (!(Date.parse(checkedAt) < end.getTime()))
      throw Error('past intake review');
    return {
      family: 'Medical writing',
      field: 'Medicine',
      stages: ['PhD / Doctoral'],
      note: 'PhD or PharmD candidates.',
      graduationWindow: 'Expected to graduate by ' + window[1],
    };
  }
  if (
    source === 'heartflow' &&
    /^system test intern/i.test(title) &&
    /automated test cases/i.test(duties) &&
    /programming experience/i.test(qualifications)
  )
    return { family: 'Software testing', field: 'Computer Science' };
  if (
    source === 'tactile-medical' &&
    /\bquality systems\b/i.test(title) &&
    /\bMDSAP audit\b/i.test(duties) &&
    /\bmedical device\b/i.test(duties) &&
    /\bengineering\b/i.test(qualifications)
  )
    return { family: 'Medical device quality systems' };

  if (source !== 'legend-biotech') return;
  if (
    /^QC Stability Coordinator\b/i.test(title) &&
    /laboratory operations/i.test(duties) &&
    /stability studies/i.test(duties) &&
    /currently pursuing a degree in microbiology[^.]*is required\.\s*Someone in their sophomore or junior year/i.test(
      requirements,
    )
  )
    return {
      family: 'Biotechnology quality control',
      field: 'Biology',
      stages: ['Undergraduate'],
      note: 'Currently pursuing a degree in microbiology, life sciences, biology or an equivalent technical discipline. Sophomores and juniors are preferred.',
    };

  if (
    !/(?:CAR-T|engineered cell products|CAR design team)/i.test(duties) ||
    !/\bflow cytometry\b/i.test(duties) ||
    !/\bimmunology\b/i.test(requirements)
  )
    return;
  const lab = { family: 'Cell therapy research', field: 'Biology' };
  if (
    /\brequirements\s*:?\s*undergraduate or master[’']s student in:?\s*immunology/i.test(
      requirements,
    )
  )
    return { ...lab, stages: ['Undergraduate', 'Master’s / Postgraduate'] };
  if (
    /^Novel CAR Design Intern\b/i.test(title) &&
    /students currently pursu?ing BS, MS, or PhD will be considered/i.test(
      requirements,
    )
  )
    return {
      ...lab,
      stages: ['Undergraduate', 'Master’s / Postgraduate', 'PhD / Doctoral'],
      note: 'Students pursuing a BS, MS or PhD are considered. The role calls for a background in immunology, cancer biology or a related field.',
    };
  if (
    /\brequirements\s*:?\s*college student or above in immunology \/ cell biology/i.test(
      requirements,
    )
  )
    return {
      ...lab,
      stages: ['Undergraduate'],
      note: 'College student or above in immunology or cell biology.',
    };
}
