import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyDetail } from '../scripts/opportunities/smart-detail-review.mjs';

test('public internship detail supports graduate students without presenting the role as graduate employment', () => {
  const now = new Date().toISOString();
  const name = '2027 Graduate Software Engineering Internships';
  const id = '744000000000001';
  const postingUrl =
    'https://jobs.smartrecruiters.com/Solidigm/' + id + '-graduate-internships';
  const detail = {
    id,
    name,
    postingUrl,
    applyUrl: postingUrl + '?oga=true',
    company: { identifier: 'Solidigm' },
    location: { country: 'us', fullLocation: 'California, United States' },
    language: { code: 'en' },
    visibility: 'PUBLIC',
    active: true,
    defaultJobAd: true,
    jobAd: {
      sections: {
        qualifications: {
          text: 'Currently pursuing a Master’s or Ph.D. degree in computer science.',
        },
        jobDescription: {
          text: 'Design and test software for storage systems.',
        },
      },
    },
  };
  const observation = {
    posting: {
      id,
      title: name,
      sourceUrl: postingUrl,
      location: 'California, United States',
    },
    status: 'pending verification',
  };
  const verified = classifyDetail('solidigm', observation, detail, now).row
    .eligibilityReview;
  assert.equal(verified.programmeType, 'Internship');
  assert.deepEqual(verified.educationStages, [
    'Master’s / Postgraduate',
    'PhD / Doctoral',
  ]);
  assert.equal(verified.deadline, undefined);
  assert.throws(
    () =>
      classifyDetail(
        'solidigm',
        observation,
        { ...detail, visibility: 'INTERNAL' },
        now,
      ),
    /identity, scope or activity/,
  );
  const sales = 'Software Sales Intern';
  assert.throws(
    () =>
      classifyDetail(
        'solidigm',
        { ...observation, posting: { ...observation.posting, title: sales } },
        { ...detail, name: sales },
        now,
      ),
    /commercial role review/,
  );
});

test('evidence-backed patent analysis accepts penultimate STEM students and keeps policy holds', () => {
  const id = '744000000000002';
  const name = 'Summer Internship - Intellectual Property Analyst';
  const postingUrl =
    'https://jobs.smartrecruiters.com/PAConsulting/' +
    id +
    '-intellectual-property-analyst';
  const now = '2026-11-21T12:00:00Z';
  const observation = {
    status: 'pending verification',
    posting: {
      id,
      title: name,
      sourceUrl: postingUrl,
      location: 'Cambridge, United Kingdom',
    },
  };
  const detail = {
    id,
    name,
    postingUrl,
    applyUrl: postingUrl + '?oga=true',
    company: { identifier: 'PAConsulting' },
    location: { country: 'gb', fullLocation: 'Cambridge, United Kingdom' },
    language: { code: 'en' },
    visibility: 'PUBLIC',
    active: true,
    defaultJobAd: true,
    releasedDate: '2026-11-18T12:15:00Z',
    jobAd: {
      sections: {
        qualifications: {
          text: 'Open to undergraduate students in their penultimate year of a degree in engineering or computer science.',
        },
        jobDescription: {
          text: 'Run patent searches, evaluate prior art and summarise the technical analysis.',
        },
      },
    },
  };
  const result = classifyDetail('pa-consulting', observation, detail, now);
  assert.equal(result.copy.roleFamily, 'Intellectual property');
  assert.equal(result.row.posting.sourcePostedDate, '2026-11-18');
  assert.deepEqual(result.row.eligibilityReview.educationStages, [
    'Undergraduate',
  ]);
  const classify = (duties, qualifications) =>
    classifyDetail(
      'pa-consulting',
      observation,
      {
        ...detail,
        jobAd: {
          sections: {
            jobDescription: { text: duties },
            qualifications: { text: qualifications },
          },
        },
      },
      now,
    );
  assert.throws(
    () =>
      classify(
        'Analyse patents for missile systems.',
        detail.jobAd.sections.qualifications.text,
      ),
    /excluded activity/,
  );
  assert.throws(
    () =>
      classify(
        'Run patent searches and evaluate prior art.',
        'Requires a completed PhD in engineering.',
      ),
    /doctoral eligibility review/,
  );
  assert.throws(
    () =>
      classify(
        'Run patent searches and evaluate prior art.',
        'Must have five years at a law firm.',
      ),
    /qualification review/,
  );
  assert.throws(
    () =>
      classify(
        'Answer emails and manage calendars.',
        detail.jobAd.sections.qualifications.text,
      ),
    /technical duties review/,
  );
});
