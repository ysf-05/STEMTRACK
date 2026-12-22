import test from 'node:test';
import assert from 'node:assert/strict';
import { opportunitiesV2 } from '../data/opportunities.ts';
import {
  educationStages,
  industryNames,
  opportunityTypes,
  stemFields,
  undergraduateYears,
  workStyles,
} from '../data/taxonomies.ts';
import { emptyPreferences, sanitisePreferences } from '../lib/preferences.ts';
import {
  rankMatches,
  scoreOpportunity,
  selectOpportunityMatches,
} from '../lib/recommendations.ts';

const listing = (id) => {
  const item = opportunitiesV2.find((entry) => entry.id === id);
  assert(item, id);
  return item;
};
const sorbent = listing('opp-d5148439f77ec848');
const clinical = listing('opp-01de3e3494c22f7a');
const medtronicEngineering = listing('opp-7ea72fdd3ddc0297');
const medtronicIt = listing('opp-aa6034d454a8e31c');
const airbusEngineering = listing('opp-436b2648ea5a5095');
const imaging = listing('opp-80685c76313e43de');
const chemicalOperator = listing('opp-731a6eb1301bc880');
const athens = listing('opp-c2626b45ddc17bc7');

/** Runs profiles through the real sanitiser so an invalid taxonomy value fails loudly. */
const profile = (values) => {
  const wanted = { ...emptyPreferences, ...values };
  const clean = sanitisePreferences(wanted);
  assert.deepEqual(clean, wanted);
  return clean;
};
const undergraduate = (year, values = {}) =>
  profile({
    stage: ['Undergraduate'],
    undergraduateYears: year ? [year] : [],
    fields: ['Engineering'],
    ...values,
  });
const withNotes = (...eligibilityNotes) => ({
  ...airbusEngineering,
  undergraduateYears: [],
  visaNotes: undefined,
  eligibilityNotes,
});

test('catalogue listings use the taxonomy that profiles are matched against', () => {
  for (const item of opportunitiesV2) {
    assert(
      item.stemFields.every((value) => stemFields.includes(value)),
      item.id,
    );
    assert(
      item.industries.every((value) => industryNames.includes(value)),
      item.id,
    );
    assert(opportunityTypes.includes(item.opportunityType), item.id);
    assert(
      item.undergraduateYears.every((value) =>
        undergraduateYears.includes(value),
      ),
      item.id,
    );
    assert(
      item.educationStages.every((value) =>
        [...educationStages, 'PhD / Doctoral'].includes(value),
      ),
      item.id,
    );
  }
});

test('research, engineering and healthcare interests cite evidence from the role', () => {
  const cases = [
    [
      sorbent,
      'Discover & Research',
      /^Research role \(“Characterization” in the title\)$/,
    ],
    [
      airbusEngineering,
      'Build & Engineer',
      /^Engineering role \(“Engineering” in the title\)$/,
    ],
    [
      clinical,
      'Treat & Care',
      /^Healthcare-related role \(“Clinical” in the title\)$/,
    ],
    [
      medtronicEngineering,
      'Treat & Care',
      /^Healthcare-related tasks \(“medical-device” in the listing\)$/,
    ],
    [
      medtronicEngineering,
      'Discover & Research',
      /^Research tasks \(“R&D” in the listing\)$/,
    ],
    [
      imaging,
      'Analyse & Model',
      /^Analysis role \(“Data Science” in the title\)$/,
    ],
  ];
  for (const [item, style, pattern] of cases) {
    const base = profile({
      stage: item.educationStages.filter(
        (stage) => stage !== 'School / Sixth Form',
      ),
    });
    const without = scoreOpportunity(item, base);
    const match = scoreOpportunity(item, { ...base, work: [style] });
    assert(match.score > without.score, [item.title, style].join(': '));
    assert(
      match.reasons.some((value) => pattern.test(value)),
      match.reasons.join(' | '),
    );
  }
});

test('an employer sector or unrelated wording is not evidence of the work', () => {
  const score = (item, style) =>
    scoreOpportunity(
      item,
      profile({
        stage: [
          'Undergraduate',
          'Master’s / Postgraduate',
          'Graduate / Early Career',
        ],
        work: [style],
      }),
    );
  const cites = (item, style, word) =>
    score(item, style).reasons.some((reason) => reason.startsWith(word));
  assert(medtronicIt.industries.includes('Healthcare / MedTech'));
  const care = scoreOpportunity(
    medtronicIt,
    undergraduate(undefined, {
      work: ['Treat & Care'],
      industries: ['Healthcare / MedTech'],
    }),
  );
  assert(
    !care.reasons.some((reason) =>
      /Healthcare-related|Patient-care/.test(reason),
    ),
  );
  assert(
    !cites(imaging, 'Treat & Care', 'Healthcare'),
    'Predictive imaging diagnostics is lithography work',
  );
  assert(
    !cites(chemicalOperator, 'Analyse & Model', 'Analysis'),
    'Plant operation is not analysis',
  );
  const titled = (title, companyName = 'Example') => ({
    ...airbusEngineering,
    title,
    companyName,
    roleFamily: undefined,
    programmeDetails: [],
    summary: `${title} with ${companyName} in Leeds.`,
  });
  assert(
    !cites(titled('Market Research Intern'), 'Discover & Research', 'Research'),
  );
  assert(
    !cites(titled('Data Scientist Intern'), 'Discover & Research', 'Research'),
  );
  assert(cites(titled('Data Scientist Intern'), 'Analyse & Model', 'Analysis'));
  assert(
    !cites(
      titled('Non-clinical Operations Intern'),
      'Treat & Care',
      'Healthcare',
    ),
  );
  assert(
    !cites(
      titled('Finance Intern', 'National Research Laboratory'),
      'Discover & Research',
      'Research',
    ),
  );
  assert(cites(titled('Nursing Placement'), 'Treat & Care', 'Patient-care'));
});

test('a strong label needs the chosen kind of work, not only a matching subject', () => {
  const match = scoreOpportunity(
    airbusEngineering,
    undergraduate(undefined, {
      work: ['Treat & Care'],
      locations: ['US'],
      opportunityTypes: ['Internship'],
    }),
  );
  assert.equal(match.eligible, true);
  assert.equal(match.label, 'Relevant match');
});

test('stage, year and place conflicts never appear as personalised matches', () => {
  const conflicts = [
    [clinical, undergraduate()],
    [
      { ...airbusEngineering, undergraduateYears: ['Penultimate year'] },
      undergraduate('First year'),
    ],
    [airbusEngineering, undergraduate(undefined, { locations: ['GB'] })],
    [
      airbusEngineering,
      undergraduate(undefined, { locations: ['Europe', 'AE'] }),
    ],
    [athens, undergraduate(undefined, { locations: ['GB'] })],
    [
      { ...airbusEngineering, workFormat: 'Remote' },
      undergraduate(undefined, { locations: ['GB'] }),
    ],
  ];
  for (const [item, prefs] of conflicts) {
    const everything = {
      ...prefs,
      fields: [...stemFields],
      industries: [...industryNames],
      work: [...workStyles],
      opportunityTypes: [...opportunityTypes],
    };
    const match = scoreOpportunity(item, everything);
    assert.equal(match.eligible, false, item.title);
    assert(match.conflicts.length > 0);
    assert.deepEqual(match.reasons, []);
    assert.equal(match.label, 'Explore further');
    assert(match.score < 0);
    assert.deepEqual(selectOpportunityMatches([item], everything), []);
  }
});

test('every real listing selected for a broad profile satisfies stage and place', () => {
  let selected = 0;
  for (const stage of [
    'Undergraduate',
    'Master’s / Postgraduate',
    'Graduate / Early Career',
  ]) {
    for (const [code, country] of [
      ['GB', 'United Kingdom'],
      ['US', 'United States'],
      ['DE', 'Germany'],
    ]) {
      const prefs = profile({
        stage: [stage],
        fields: [...stemFields],
        locations: [code],
      });
      const matches = selectOpportunityMatches(opportunitiesV2, prefs);
      selected += matches.length;
      for (const { item } of matches) {
        assert(item.educationStages.includes(stage), item.id);
        assert(
          item.locationDetails.some((place) => place.country === country),
          item.id,
        );
      }
      const ranked = rankMatches(opportunitiesV2, scoreOpportunity, prefs);
      const firstConflict = ranked.findIndex((match) => !match.eligible);
      assert(
        ranked.slice(firstConflict).every((match) => !match.eligible),
        'Conflicts rank last',
      );
    }
  }
  assert(selected > 0);
});

test('explicit year wording in the requirements is respected when the year field is empty', () => {
  const cases = [
    [
      'Looking for a student currently in their penultimate year pursuing a relevant degree',
      ['Penultimate year'],
      ['First year', 'Intermediate year', 'Final year'],
    ],
    [
      'Education: Rising Junior or Senior pursuing an undergraduate degree',
      ['Intermediate year', 'Penultimate year'],
      ['First year', 'Final year'],
    ],
    [
      'Enrolled with minimum sophomore standing full-time',
      ['Intermediate year', 'Penultimate year', 'Final year'],
      ['First year'],
    ],
    [
      'Related engineering field, second year or beyond',
      ['Intermediate year', 'Final year'],
      ['First year'],
    ],
    [
      'Must be at least junior standing',
      ['Intermediate year', 'Penultimate year', 'Final year'],
      ['First year'],
    ],
    [
      'Open to penultimate or final-year undergraduates',
      ['Penultimate year', 'Final year'],
      ['First year'],
    ],
  ];
  for (const [note, open, closed] of cases) {
    for (const year of open)
      assert.equal(
        scoreOpportunity(withNotes(note), undergraduate(year)).eligible,
        true,
        [note, year].join(': '),
      );
    for (const year of closed)
      assert.equal(
        scoreOpportunity(withNotes(note), undergraduate(year)).eligible,
        false,
        [note, year].join(': '),
      );
  }
  const unsure = scoreOpportunity(
    withNotes('Must be at least junior standing'),
    undergraduate('Intermediate year'),
  );
  assert(unsure.checks.includes('Check the study-year requirement'));
  assert(!unsure.reasons.includes('Intermediate year'));
});

test('silence, preferences and unrelated wording never become year restrictions', () => {
  for (const note of [
    'Undergraduate engineering eligibility applies',
    'Desired Qualifications: Sophomore or Junior class standing preferred',
    'Support senior members and work with junior designers',
    'Should have successfully completed at least their first year of study',
    'All years welcome, including final-year students',
    'You will present a final year project',
    'Final-year Master’s students may also apply',
  ]) {
    for (const year of undergraduateYears) {
      const match = scoreOpportunity(withNotes(note), undergraduate(year));
      assert.equal(match.eligible, true, [note, year].join(': '));
      assert(
        !match.reasons.includes(year),
        'An unstated year is never claimed as a reason',
      );
      assert(
        match.checks.some((check) => /study[- ]year/.test(check)),
        note,
      );
    }
  }
});

test('a year limit closes only the undergraduate route', () => {
  const item = {
    ...medtronicEngineering,
    undergraduateYears: ['Penultimate year'],
  };
  const match = scoreOpportunity(
    item,
    undergraduate('First year', {
      stage: ['Undergraduate', 'Master’s / Postgraduate'],
    }),
  );
  assert.equal(match.eligible, true);
  assert(!match.reasons.includes('Undergraduate'));
  assert(match.reasons.includes('Master’s / Postgraduate'));
});

test('an unclear location is unconfirmed, neither a match nor a mismatch', () => {
  const vague = (locations) => ({
    ...airbusEngineering,
    locationDetails: undefined,
    locations,
  });
  const prefs = undergraduate(undefined, {
    locations: ['GB'],
    work: ['Build & Engineer'],
    opportunityTypes: ['Internship'],
  });
  for (const locations of [[], ['Europe']]) {
    const match = scoreOpportunity(vague(locations), prefs);
    assert.equal(match.eligible, true);
    assert(
      match.checks.includes('The listing does not confirm a country you chose'),
    );
    assert(!match.reasons.includes('United Kingdom'));
    assert.notEqual(match.label, 'Excellent match');
  }
  assert.equal(scoreOpportunity(vague(['USA']), prefs).eligible, false);
  assert.equal(scoreOpportunity(vague(['Middle East']), prefs).eligible, false);
  assert.equal(
    scoreOpportunity(vague(['UK']), prefs).reasons.includes('United Kingdom'),
    true,
  );
});

test('overlapping place choices count once and name the country', () => {
  const uk = {
    ...airbusEngineering,
    locations: ['UK'],
    locationDetails: [{ country: 'United Kingdom', region: 'Europe' }],
  };
  const one = scoreOpportunity(
    uk,
    undergraduate(undefined, { locations: ['GB'] }),
  );
  const both = scoreOpportunity(
    uk,
    undergraduate(undefined, { locations: ['Europe', 'GB'] }),
  );
  assert.equal(both.score, one.score);
  assert(
    both.reasons.includes('United Kingdom') && !both.reasons.includes('Europe'),
  );
});

test('a subject named in the degree requirements counts, but a school grade does not', () => {
  const prefs = undergraduate(undefined, { fields: ['Physics'] });
  const named = scoreOpportunity(
    withNotes('Pursuing a degree in Engineering, Physics or a related field'),
    prefs,
  );
  assert(named.reasons.includes('Physics named in the requirements'));
  assert.equal(
    selectOpportunityMatches([withNotes('Students need GCSE Physics')], prefs)
      .length,
    0,
  );
});

test('a different subject stays eligible but is not presented as personalised', () => {
  const prefs = undergraduate(undefined, {
    fields: ['Biology'],
    locations: ['US'],
  });
  const match = scoreOpportunity(airbusEngineering, prefs);
  assert.equal(match.eligible, true);
  assert.equal(match.label, 'Explore further');
  assert.deepEqual(selectOpportunityMatches([airbusEngineering], prefs), []);
});

test('unanswered graduation and nationality rules are flagged and never rated Excellent', () => {
  const prefs = undergraduate('Penultimate year', {
    work: ['Build & Engineer'],
    locations: ['US'],
    opportunityTypes: ['Internship'],
  });
  assert.equal(
    scoreOpportunity(airbusEngineering, prefs).label,
    'Excellent match',
  );
  const match = scoreOpportunity(medtronicEngineering, prefs);
  assert.equal(match.label, 'Strong match');
  assert(match.checks.includes('Check the graduation dates'));
  assert(
    match.checks.includes('Check the nationality or work-authorisation rules'),
  );
  const nationals = scoreOpportunity(
    withNotes('UAE Nationals with Family Book only'),
    prefs,
  );
  assert(
    nationals.checks.includes(
      'Check the nationality or work-authorisation rules',
    ),
  );
});

test('selection needs a study stage, honours the limit and orders by strength', () => {
  assert.deepEqual(
    selectOpportunityMatches(
      opportunitiesV2,
      profile({ fields: ['Engineering'] }),
    ),
    [],
  );
  assert.equal(
    scoreOpportunity(airbusEngineering, emptyPreferences).label,
    'Explore further',
  );
  const prefs = undergraduate('Penultimate year', {
    work: ['Build & Engineer'],
    locations: ['US'],
  });
  const matches = selectOpportunityMatches(opportunitiesV2, prefs);
  assert(matches.length > 2);
  assert.deepEqual(
    selectOpportunityMatches(opportunitiesV2, prefs, 2),
    matches.slice(0, 2),
  );
  const order = ['Excellent match', 'Strong match', 'Relevant match'];
  assert(
    matches.every(
      (match, index) =>
        index === 0 ||
        order.indexOf(matches[index - 1].label) <= order.indexOf(match.label),
    ),
  );
  assert(
    matches.every(
      (match) => match.reasons.length > 0 && match.reasons.length <= 4,
    ),
  );
});
