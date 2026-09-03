import type { ArticleSection, Insight } from './types';

const insightSeeds: Insight[] = [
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
    relatedOpportunityIds: ['opp-d5148439f77ec848', 'opp-c2626b45ddc17bc7', 'opp-436b2648ea5a5095'],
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
    relatedOpportunityIds: ['opp-01de3e3494c22f7a', 'opp-7ea72fdd3ddc0297'],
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
    relatedOpportunityIds: ['opp-f80041bbe17a700d', 'opp-80685c76313e43de'],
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
    relatedOpportunityIds: ['opp-65989966d40df2ba'],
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
    relatedOpportunityIds: ['opp-c2626b45ddc17bc7', 'opp-aa6034d454a8e31c'],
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
    relatedOpportunityIds: ['opp-7ea72fdd3ddc0297', 'opp-e255b345f5a7498d'],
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
    relatedOpportunityIds: ['opp-f80041bbe17a700d', 'opp-d5148439f77ec848', 'opp-80685c76313e43de'],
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
    relatedOpportunityIds: ['opp-d2450bdedb82309e', 'opp-d5148439f77ec848'],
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
    relatedOpportunityIds: ['opp-270330067320cb29', 'opp-24b922116d812ee0'],
    tags: [
      'Applications',
      'Undergraduate',
      'Engineering',
      'Materials Science',
      'Physics',
    ],
  },
];

const insightExpansions: Record<string, ArticleSection[]> = {
  'career-experiments': [
    { heading: 'Compare the reality with your assumptions', paragraphs: ['Before the experiment, write down what you expect to enjoy, what you think will be difficult and what a normal week might contain. Afterwards, compare those assumptions with what you observed. A useful test can make a direction more attractive, less attractive or simply more specific.', 'Talk to someone doing the work and ask about recent tasks rather than a general job description. Questions about decisions, collaborators, deadlines and trade-offs reveal far more than asking whether they enjoy their career.'] },
    { heading: 'Turn the result into a next step', paragraphs: ['If the work still interests you, increase the realism gradually: move from reading to a short project, from a project to shadowing, and from shadowing to a placement or research experience. If it does not, name the part that failed the test and carry the useful evidence into your next exploration.', 'The goal is not certainty. It is a better-informed decision and a clearer idea of what to test next.'], callout: 'A good career experiment produces evidence, even when the answer is “not this.”' },
  ],
  'life-science-beyond-lab': [
    { heading: 'See how the roles connect', paragraphs: ['A therapy, diagnostic or research tool moves through discovery, evidence generation, quality, regulation, manufacturing, adoption and communication. Each stage needs people who can interpret biological evidence while working with different constraints.', 'For example, a regulatory role may compare evidence with formal requirements, a product role may translate clinical needs into priorities, and a scientific editor may test whether a claim is supported. The scientific foundation remains useful even when experiments are no longer the daily activity.'] },
    { heading: 'Test a route without abandoning science', paragraphs: ['Choose one adjacent function and complete a small piece of representative work: critique a public clinical paper, draft a plain-language evidence summary, map the stakeholders for a diagnostic product or analyse how a laboratory process scales. Ask a practitioner to comment on your reasoning.', 'Describe the transition through transferable evidence—careful interpretation, uncertainty, documentation and communication—rather than presenting it as an escape from the laboratory.'] },
  ],
  'semiconductor-engineering': [
    { heading: 'Understand the manufacturing loop', paragraphs: ['Semiconductor teams repeatedly move between a target, a process step, measurements and a decision. A yield engineer may trace why devices fail, while an equipment engineer improves the stability of the tool that performs the process. Design, manufacturing and test exchange evidence continuously.', 'That loop explains why statistics, materials behaviour, electronics, software and precise documentation all matter. Few early-career engineers own an entire chip; they improve one part of a tightly connected system.'] },
    { heading: 'Build relevant evidence at university', paragraphs: ['A fabrication facility is not required for a credible starting portfolio. You can analyse noisy measurement data, automate a repeatable test, model heat or transport, document a controlled experiment or investigate the causes of variation in a process.', 'Make the constraints visible in your write-up: what could be measured, what changed, how you checked the result and what you would do next. That discipline resembles the work more closely than a polished result without a traceable method.'] },
  ],
  'technical-product': [
    { heading: 'Practise at the boundary between people and systems', paragraphs: ['Technical product work sits between user needs, engineering constraints and organisational goals. The strongest candidates can follow a technical discussion, identify the decision it affects and explain the consequence to people with different expertise.', 'Look for chances to clarify requirements, define success measures or coordinate a small release in a student team. The role is not simply presenting ideas; it is helping a group make and revisit informed choices.'] },
    { heading: 'Show judgement, not a list of features', paragraphs: ['For a portfolio case study, choose a technical product you understand and state the user problem, constraints and competing options. Explain what you would prioritise now, what evidence would change your mind and which risks need specialist input.', 'Engineers moving into product do not need to hide their technical background. They need to show that they can use it selectively while giving design, commercial, safety and accessibility questions proper weight.'] },
  ],
  'data-across-sectors': [
    { heading: 'Notice the operating context', paragraphs: ['A model used to prioritise maintenance has different consequences from one used to support a clinical decision or explore a scientific hypothesis. Data quality, acceptable error, review processes and the people affected all change with the setting.', 'When comparing roles, ask where data comes from, who acts on the output, how performance is monitored and what happens when the system is uncertain. Those questions reveal both the technical challenge and the responsibility attached to it.'] },
    { heading: 'Choose projects that expose trade-offs', paragraphs: ['Use a public dataset to answer a defined domain question, then document missing values, bias, alternative explanations and how the result would be validated. Add a simple baseline before a complex model and explain whether the extra complexity earns its place.', 'A strong portfolio makes your decisions inspectable. Clear framing, careful evaluation and honest limits often say more about readiness than another tool added to a skills list.'] },
  ],
  'medtech-careers': [
    { heading: 'Trace a product from need to use', paragraphs: ['Take one device or digital health tool and follow its path: the unmet need, early design, verification, clinical evidence, approval, manufacturing, training and use in care. This exposes roles that a list of job titles can hide.', 'An engineer may work on sensing or reliability, a scientist on assay performance, a clinician on workflow and risk, and a quality specialist on evidence that the process remains controlled. Progress depends on those viewpoints meeting.'] },
    { heading: 'Explore with safety in mind', paragraphs: ['Student projects can demonstrate relevant thinking without making medical claims. Define the intended user, identify plausible failure modes, test accessibility, document assumptions and explain what evidence would be required before real-world use.', 'When speaking to employers, ask how junior staff learn the quality system, how user feedback reaches technical teams and where clinical expertise enters a decision. The answers help distinguish superficial health branding from substantive MedTech work.'] },
  ],
  'first-research-placement': [
    { heading: 'Read before you write', paragraphs: ['Identify a small set of groups whose recent questions genuinely interest you. Read a project page and one accessible paper or talk from each. You do not need to master the field; you do need enough context to explain why their work, rather than research in general, caught your attention.', 'A concise message can name that connection, state the skills you already bring and ask about a bounded contribution. Make your availability and any funding constraints clear so the recipient can judge what is realistic.'] },
    { heading: 'Prepare for more than one outcome', paragraphs: ['A declined request may reflect timing, supervision or funding rather than your potential. Contact several suitable groups, speak with teaching staff, check formal schemes and consider data, literature or technical-support projects alongside bench work.', 'Once you begin, agree what success looks like and keep a weekly record of questions, methods, setbacks and decisions. That record will later help you describe the experience with substance rather than relying on the laboratory name.'] },
  ],
  'climate-entry': [
    { heading: 'Connect technology to deployment', paragraphs: ['Climate impact depends on more than whether a technology works in isolation. Infrastructure, materials, permitting, finance, community needs, regulation and maintenance shape whether it can operate at meaningful scale.', 'A physicist might improve sensing, a chemist might work on catalysis, an engineer might design a system, and a data scientist might evaluate performance across sites. Each contribution becomes more valuable when its connection to the wider deployment problem is understood.'] },
    { heading: 'Choose a problem with a measurable boundary', paragraphs: ['Avoid trying to solve climate change in one portfolio project. Estimate heat loss in a building, compare storage options for a stated use case, analyse public air-quality measurements or map the lifecycle questions around a material.', 'State the system boundary, units, assumptions and trade-offs. This makes the work easier to evaluate and shows employers that you can move from a broad mission to a defensible technical question.'] },
  ],
  'industrial-placement': [
    { heading: 'Learn how decisions travel', paragraphs: ['Pay attention to how work moves from an initial request to a reviewed result. Notice who defines requirements, where evidence is recorded, how safety or quality enters the process and which decisions require another discipline.', 'Ask for context when appropriate and keep a private learning log that excludes confidential details. Mapping these connections helps you understand the organisation and gives you better questions for future roles.'] },
    { heading: 'Leave with portable evidence', paragraphs: ['At the end of each project, capture the situation, your responsibility, the judgement you exercised and the result. Include collaboration and changes of direction, not only the final technical output.', 'Seek feedback before the placement ends and identify one capability to strengthen next. The most useful outcome is not a claim that you have “industry experience”; it is a precise account of how you worked under real constraints and what you learned.'] },
  ],
};

export const insightsV2: Insight[] = insightSeeds.map((insight) => ({
  ...insight,
  bodySections: [...insight.bodySections, ...(insightExpansions[insight.id] ?? [])],
}));
