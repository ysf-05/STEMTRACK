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
