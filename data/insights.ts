import type { Insight } from './types';

export const insightsV2: Insight[] = [
  {
    id: 'career-experiments',
    slug: 'test-a-stem-career-direction-before-committing',
    title: 'How to test a STEM career direction before committing',
    standfirst:
      'A small, well-chosen experiment can teach you more than weeks of abstract career research.',
    category: 'Careers',
    publishedDate: '2026-08-30',
    readingTime: 7,
    featured: true,
    bodySections: [
      {
        heading: 'Start with the work, not the label',
        paragraphs: [
          'Choose one question about the daily work: whether you enjoy experimentation, building systems, explaining evidence or coordinating decisions. Job titles are too broad to answer that for you.',
        ],
      },
      {
        heading: 'Design a low-cost test',
        paragraphs: [
          'Use a project, society role, short placement, informational conversation or public dataset to recreate one part of the work. Define what you want to notice before you begin.',
        ],
        callout:
          'A career experiment should reduce uncertainty, not prove a lifelong identity.',
      },
      {
        heading: 'Record what changed',
        paragraphs: [
          'Write down what gave you energy, what felt frustrating and which skills you want to develop next. Use that evidence to choose the next experiment.',
        ],
      },
    ],
    relatedCareerIds: [
      'biotech-researcher',
      'aerospace-engineer',
      'data-scientist',
      'strategy-consultant',
    ],
    relatedIndustryIds: [
      'biotechnology',
      'aerospace',
      'technology',
      'consulting',
    ],
    relatedCompanyIds: ['gsk', 'airbus', 'microsoft', 'deloitte'],
    relatedOpportunityIds: ['opp-03', 'opp-06', 'opp-08'],
    tags: [
      'Career exploration',
      'Biology',
      'Physics',
      'Engineering',
      'Computer Science',
    ],
  },
  {
    id: 'life-science-beyond-lab',
    slug: 'life-science-careers-beyond-the-laboratory',
    title: 'Life-science careers beyond the laboratory',
    standfirst:
      'Biology and biomedical training can travel into clinical development, data, regulation, products and scientific communication.',
    category: 'Careers',
    publishedDate: '2026-08-24',
    readingTime: 6,
    featured: false,
    bodySections: [
      {
        heading: 'Map the capability you want to keep',
        paragraphs: [
          'Some graduates want to stay close to experiments; others value biological reasoning but prefer people, systems or decisions. Both are legitimate starting points.',
        ],
      },
      {
        heading: 'Look across the development pathway',
        paragraphs: [
          'A health technology moves through discovery, evidence generation, product design, clinical use, quality and communication. Each stage needs different combinations of scientific depth and working style.',
        ],
        callout: 'Leaving the bench does not mean leaving science.',
      },
      {
        heading: 'Build a bridge',
        paragraphs: [
          'Pair subject knowledge with one adjacent signal: a data project, regulatory case study, product critique or piece of public-facing science writing.',
        ],
      },
    ],
    relatedCareerIds: [
      'biotech-researcher',
      'pharmaceutical-r-and-d-scientist',
      'data-scientist',
      'scientific-publishing',
    ],
    relatedIndustryIds: [
      'biotechnology',
      'pharmaceuticals',
      'healthcare-medtech',
    ],
    relatedCompanyIds: ['amgen', 'roche', 'medtronic'],
    relatedOpportunityIds: ['opp-03', 'opp-07'],
    tags: ['Biology', 'Medicine', 'Healthcare / MedTech', 'Career exploration'],
  },
  {
    id: 'semiconductor-engineering',
    slug: 'what-semiconductor-engineers-actually-work-on',
    title: 'What semiconductor engineers actually work on',
    standfirst:
      'Chip making is a chain of physics, materials, equipment, software and disciplined process control.',
    category: 'Industries & Technology',
    publishedDate: '2026-08-18',
    readingTime: 7,
    featured: false,
    bodySections: [
      {
        heading: 'The work is wider than chip design',
        paragraphs: [
          'Device architecture matters, but so do lithography, deposition, etching, metrology, packaging, equipment reliability and the software that controls a fabrication line.',
        ],
      },
      {
        heading: 'Different degrees enter differently',
        paragraphs: [
          'Physics supports device and measurement thinking; materials science supports interfaces and reliability; engineering supports equipment and process integration; computing supports design tools and automation.',
        ],
        callout: 'A semiconductor fab is a high-precision learning system.',
      },
      {
        heading: 'Show evidence of disciplined problem-solving',
        paragraphs: [
          'Projects involving experiments, statistics, electronics, control or root-cause analysis can all demonstrate relevant habits, even without cleanroom access.',
        ],
      },
    ],
    relatedCareerIds: [
      'semiconductor-process-engineer',
      'materials-scientist',
      'data-scientist',
    ],
    relatedIndustryIds: ['semiconductors', 'advanced-materials'],
    relatedCompanyIds: ['asml', 'intel', 'tsmc'],
    relatedOpportunityIds: ['opp-04'],
    tags: [
      'Semiconductors',
      'Physics',
      'Engineering',
      'Materials Science',
      'Computer Science',
    ],
  },
  {
    id: 'technical-product',
    slug: 'how-engineers-move-into-technical-product-roles',
    title: 'How engineers move into technical product roles',
    standfirst:
      'Technical product work rewards people who can understand systems, users and trade-offs without pretending to be every specialist.',
    category: 'Skills & Work',
    publishedDate: '2026-08-11',
    readingTime: 6,
    featured: false,
    bodySections: [
      {
        heading: 'Keep the systems mindset',
        paragraphs: [
          'Engineering teaches you to reason about constraints, interfaces and failure. Product work applies those habits to deciding which user problem a team should solve next.',
        ],
      },
      {
        heading: 'Learn to make priorities explicit',
        paragraphs: [
          'A useful product decision connects user evidence, technical effort, risk and the organisation’s purpose. The goal is not to produce the longest roadmap.',
        ],
        callout:
          'Technical credibility matters most when it improves a shared decision.',
      },
      {
        heading: 'Create product evidence',
        paragraphs: [
          'Lead a small cross-functional project, interview users of a technical tool, write a decision memo or measure how a delivered change performs.',
        ],
      },
    ],
    relatedCareerIds: [
      'technical-product-manager',
      'technology-consultant',
      'aerospace-engineer',
    ],
    relatedIndustryIds: ['technology', 'healthcare-medtech', 'aerospace'],
    relatedCompanyIds: ['microsoft', 'siemens', 'medtronic'],
    relatedOpportunityIds: ['opp-08'],
    tags: [
      'Engineering',
      'Computer Science',
      'Commercialise & Grow',
      'Product',
    ],
  },
  {
    id: 'data-across-sectors',
    slug: 'what-data-careers-look-like-across-stem',
    title: 'What data careers look like across STEM',
    standfirst:
      'The same analytical toolkit can support healthcare, climate systems, manufacturing, research and public services.',
    category: 'Industries & Technology',
    publishedDate: '2026-08-03',
    readingTime: 7,
    featured: false,
    bodySections: [
      {
        heading: 'Domain changes the question',
        paragraphs: [
          'A model is useful only in relation to a real decision. Clinical risk, equipment reliability and energy demand each require different evidence, safeguards and definitions of error.',
        ],
      },
      {
        heading: 'Look beyond model accuracy',
        paragraphs: [
          'Data quality, experimental design, uncertainty, implementation and communication often determine whether analysis changes anything.',
        ],
        callout:
          'A strong data career combines transferable methods with respect for domain context.',
      },
      {
        heading: 'Build a portfolio with consequences',
        paragraphs: [
          'Choose projects where you can explain who would use the result, what could go wrong and how you evaluated whether the work helped.',
        ],
      },
    ],
    relatedCareerIds: [
      'data-scientist',
      'energy-analyst',
      'technology-consultant',
    ],
    relatedIndustryIds: [
      'technology',
      'healthcare-medtech',
      'climate-sustainability',
    ],
    relatedCompanyIds: ['google', 'ge-healthcare', 'siemens-energy'],
    relatedOpportunityIds: ['opp-02', 'opp-07'],
    tags: [
      'Data',
      'Mathematics',
      'Computer Science',
      'Healthcare / MedTech',
      'Climate & Sustainability',
    ],
  },
  {
    id: 'medtech-careers',
    slug: 'understanding-medtech-careers',
    title: 'Understanding MedTech careers',
    standfirst:
      'Medical technology sits where clinical needs meet engineering, evidence, regulation and real-world use.',
    category: 'Industries & Technology',
    publishedDate: '2026-07-27',
    readingTime: 6,
    featured: false,
    bodySections: [
      {
        heading: 'Start with the care pathway',
        paragraphs: [
          'Useful devices and digital tools solve a specific problem for patients or care teams. Understanding that setting matters as much as understanding the technology.',
        ],
      },
      {
        heading: 'Many disciplines contribute',
        paragraphs: [
          'Engineers design and verify systems; physicists work on imaging; biologists shape diagnostics; software teams build digital tools; clinical and regulatory specialists protect safe use.',
        ],
        callout:
          'MedTech is a team sport organised around evidence and patient need.',
      },
      {
        heading: 'Investigate the constraints',
        paragraphs: [
          'Ask how teams test safety, involve users, manage clinical data and monitor a product after launch. These questions reveal the substance behind a title.',
        ],
      },
    ],
    relatedCareerIds: [
      'technical-product-manager',
      'data-scientist',
      'pharmaceutical-r-and-d-scientist',
    ],
    relatedIndustryIds: ['healthcare-medtech', 'biotechnology'],
    relatedCompanyIds: ['medtronic', 'philips', 'siemens-healthineers'],
    relatedOpportunityIds: ['opp-07'],
    tags: ['Healthcare / MedTech', 'Medicine', 'Engineering', 'Biology'],
  },
  {
    id: 'first-research-placement',
    slug: 'finding-your-first-research-placement',
    title: 'Finding your first research placement',
    standfirst:
      'A focused approach that shows real fit is more persuasive than a generic message sent everywhere.',
    category: 'Research & Study',
    publishedDate: '2026-07-19',
    readingTime: 6,
    featured: false,
    bodySections: [
      {
        heading: 'Choose questions, not prestige',
        paragraphs: [
          'Read recent work and identify a method or question you can explain in your own words. Look for groups where your current skills could support a defined piece of work.',
        ],
      },
      {
        heading: 'Make the request concrete',
        paragraphs: [
          'State your stage, availability, relevant experience and what you hope to learn. Make clear whether you need funding or academic credit.',
        ],
        callout:
          'A good message makes it easy to understand your fit and answer you honestly.',
      },
      {
        heading: 'Build parallel routes',
        paragraphs: [
          'University projects, public research programmes, technical assistant roles and industry placements can all build credible research evidence.',
        ],
      },
    ],
    relatedCareerIds: [
      'biotech-researcher',
      'materials-scientist',
      'pharmaceutical-r-and-d-scientist',
    ],
    relatedIndustryIds: [
      'biotechnology',
      'advanced-materials',
      'pharmaceuticals',
    ],
    relatedCompanyIds: ['thermo-fisher-scientific', 'illumina', 'astrazeneca'],
    relatedOpportunityIds: ['opp-03', 'opp-04', 'opp-07'],
    tags: [
      'Research',
      'Applications',
      'Biology',
      'Chemistry',
      'Materials Science',
    ],
  },
  {
    id: 'climate-entry',
    slug: 'how-different-stem-degrees-enter-climate-technology',
    title: 'How different STEM degrees enter climate technology',
    standfirst:
      'Climate technology needs more than one subject: it combines physical systems, materials, data, environmental evidence and implementation.',
    category: 'Careers',
    publishedDate: '2026-07-10',
    readingTime: 7,
    featured: false,
    bodySections: [
      {
        heading: 'Find your technical lever',
        paragraphs: [
          'Engineers may improve equipment and grids; chemists and materials scientists may work on storage or capture; physicists may model systems; environmental scientists may measure impacts.',
        ],
      },
      {
        heading: 'Follow the path to implementation',
        paragraphs: [
          'A credible role connects analysis to a technology, operation, policy or measurable environmental outcome. Ask what changes because the work exists.',
        ],
        callout:
          'Climate is a shared problem, not a single-discipline career category.',
      },
      {
        heading: 'Learn the surrounding system',
        paragraphs: [
          'Keep your technical depth while learning enough about infrastructure, users, regulation and operations to understand how solutions are adopted.',
        ],
      },
    ],
    relatedCareerIds: [
      'sustainability-consultant',
      'battery-scientist',
      'energy-analyst',
      'materials-scientist',
    ],
    relatedIndustryIds: [
      'climate-sustainability',
      'energy',
      'advanced-materials',
    ],
    relatedCompanyIds: ['orsted', 'vestas', 'climeworks'],
    relatedOpportunityIds: ['opp-02', 'opp-05'],
    tags: [
      'Climate & Sustainability',
      'Engineering',
      'Chemistry',
      'Physics',
      'Environmental / Earth Science',
    ],
  },
  {
    id: 'industrial-placement',
    slug: 'what-an-industrial-placement-actually-changes',
    title: 'What an industrial placement actually changes',
    standfirst:
      'The value is not simply a line on your CV; it is learning how technical work behaves inside a real organisation.',
    category: 'Applications',
    publishedDate: '2026-06-29',
    readingTime: 5,
    featured: false,
    bodySections: [
      {
        heading: 'You learn the constraints',
        paragraphs: [
          'University projects rarely reproduce production schedules, quality systems, customer needs and the need to coordinate decisions across teams. A placement makes those constraints visible.',
        ],
      },
      {
        heading: 'You gain better career questions',
        paragraphs: [
          'Notice the balance of deep work and meetings, how decisions are reviewed, what junior colleagues own and which environments help you learn.',
        ],
        callout:
          'Use a placement to gather evidence about fit, not to lock yourself into one sector.',
      },
      {
        heading: 'Make the learning legible',
        paragraphs: [
          'Keep a record of decisions, collaboration and improvements you contributed to. Describe the problem and your judgement, not confidential detail.',
        ],
      },
    ],
    relatedCareerIds: [
      'materials-scientist',
      'aerospace-engineer',
      'semiconductor-process-engineer',
    ],
    relatedIndustryIds: ['advanced-materials', 'aerospace', 'semiconductors'],
    relatedCompanyIds: ['saint-gobain', 'airbus', 'asml'],
    relatedOpportunityIds: ['opp-01', 'opp-08'],
    tags: [
      'Applications',
      'Undergraduate',
      'Engineering',
      'Materials Science',
      'Physics',
    ],
  },
];
