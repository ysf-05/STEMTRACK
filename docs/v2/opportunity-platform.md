# University opportunity coverage and source pilot

Launch regions are North America (US, CA), Europe (GB, FR, DE) and Middle East (AE, SA). Netherlands, Switzerland and Qatar are expansion candidates. Review at least two maintainable official sources and ten in-scope openings verified over 90 days, with evidence of recurring recruitment, before widening the Path Finder.

Prioritise undergraduates, master’s students, PhD students and recent graduates. Check the employer’s requirements independently of programme titles. Record current enrolment, study year, completed qualification and graduation window separately. A completed-PhD role belongs to the graduate/early-career route when appropriate. Preserve employer-stated locations and absence of stated pay, deadline, work format or sponsorship.

| Candidate | Pilot status |
| --- | --- |
| [Planet](https://www.planet.com/company/careers/) | Greenhouse, 111 raw postings observed. Check role-level STEM, university and civil-use evidence. |
| [CERN](https://be-dep-abp.web.cern.ch/job-opportunities) | SmartRecruiters, 57 raw postings observed. Adapter test source. Swiss placements stay outside launch discovery. |
| [UKRI/STFC](https://www.ukri.org/what-we-do/developing-people-and-skills/research-skills-initiatives/apprenticeships-internships-and-placements/), [ORNL](https://www.ornl.gov/internships/suli/), [KAUST](https://cemse.kaust.edu.sa/internship-opportunities) | Official research programme sources. Check specific intakes, constraints and publication rights. |
| [NRC Canada](https://www.nrc.canada.ca/en/corporate/careers/nrc-co-op-program), [CEA France](https://www.emploi.cea.fr/), [Fraunhofer Germany](https://www.fraunhofer.de/en/jobs-and-career/students_trainees/internships.html), [MBZUAI UAE](https://mbzuai.ac.ae/academics/pathway-programs/mbzuai-global-research-internship-program) | Official country-specific routes. Check individual intake status, eligibility and source terms before adding records. |
| ASML, imec, EMBL, Arm, UAE registry employers | Review recurring university opportunities and permitted source interfaces in the next coverage batch. |

## Run the pilot

```sh
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts dry-run planet
node --experimental-strip-types scripts/opportunities/source-pilot-cli.ts dry-run cern
```

Apply `supabase/stemtrack-source-pilot.sql` only to staging when activating persistence. For operator commands, provide a TLS-verified staging connection as `STEMTRACK_STAGING_DATABASE_URL` and have `psql` available. The CLI accepts only the registered staging project. The GitHub manual staging job needs the matching environment secret and a TLS trust store accepted by libpq. Its dry-run mode works without a database connection.

Run `staging <source>` to reconcile observations, `queue <source>` to list them, and `approve <source> <id> <review.json>` to record a fresh listing-specific decision. The JSON follows the `EligibilityReview` type. Review the official posting and its application destination, keep evidence private, and confirm country codes. The pilot accepts same-listing supported Apply destinations. Send exceptions through manual review. Run `expire <source>` to close verified passed deadlines or `review <source> <id> <explicit-closure|absence-confirmed|restore|hold|archive> <evidence>` for a reasoned decision.

The source row stores revision history and last successful check. Greenhouse description changes are detected by digest so the pilot does not retain full descriptions. SmartRecruiters revisions cover the fields supplied by its public list endpoint. Review material qualification and deadline changes at the original posting. Compare-and-swap protects simultaneous operator writes. Failed and partial feeds preserve prior observations. Two complete checks separated by 24 hours are required before a reviewer can confirm closure on feed absence. Rate limits and mass changes surface as run failures. The private pilot store has no public write path. A private active observation still needs the reviewed promotion workflow before appearing on STEMTRACK.

Useful health measures include overdue successful runs, in-scope reviewed count, review queue age, stale rate, duplicate rate, closure lag and active inventory by country and discipline. Use existing approved connectors or a permitted manual route for Workday employers.
