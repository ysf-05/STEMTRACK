import type { Career, CareerCrossover } from './types';

export const careersV2: Career[] = [
  {
    id: 'intellectual-property-analyst',
    slug: 'intellectual-property-analyst',
    title: 'Intellectual Property Analyst',
    summary:
      'Research patents and explain how new scientific or engineering ideas differ from existing inventions.',
    description:
      'Intellectual property analysts read scientific literature and patent claims to map an area of technology. They explain the strength and limits of the evidence to engineers, researchers and patent specialists.',
    workStyles: ['Protect & Regulate', 'Analyse & Model'],
    stemFields: [
      'Chemistry',
      'Engineering',
      'Physics',
      'Materials Science',
      'Computer Science',
    ],
    industries: [
      'Consulting',
      'Advanced Materials',
      'Pharmaceuticals',
      'Technology',
    ],
    typicalTasks: [
      'Create a search strategy for related inventions',
      'Compare technical features and patent claims',
      'Prepare evidence summaries for research and legal teams',
    ],
    projectExample:
      'Map published patents for a new battery recycling method and show which design questions need further technical or legal review.',
    skills: [
      'Technical reading',
      'Literature search',
      'Evidence synthesis',
      'Clear writing',
      'Data interpretation',
    ],
    educationRoutes: [
      'STEM degree in a relevant technical field',
      'Patent search or research project',
      'IP analyst internship or graduate role',
    ],
    postgraduateStudy:
      'Advanced study can help with specialised chemistry or biotechnology portfolios. Patent attorney qualification follows a separate professional route.',
    exampleCompanyIds: ['pa-consulting'],
    pathwaySteps: [
      {
        title: 'Analyst route',
        steps: [
          'Relevant technical degree',
          'Practice prior-art searches',
          'Apply for an IP analyst role',
        ],
      },
      {
        title: 'Research route',
        steps: [
          'STEM research project',
          'Work with a technology transfer team',
          'Apply for a technical IP role',
        ],
      },
    ],
    competitiveness:
      'Provide a concise evidence summary with explicit search boundaries and explain the technical reasoning behind it.',
    relatedCareerIds: ['materials-scientist', 'technology-consultant'],
    tags: ['Patents', 'Intellectual property', 'Technical analysis'],
  },
  {
    id: 'technology-strategy-analyst',
    slug: 'technology-strategy-analyst',
    title: 'Technology Strategy Analyst',
    summary:
      'Evaluate technical options and help organisations decide which products or capabilities to invest in.',
    description:
      'Technology strategy analysts combine technical reading, quantitative analysis and customer research to recommend where an organisation should invest, prototype or gather more evidence.',
    workStyles: [
      'Advise & Strategise',
      'Commercialise & Grow',
      'Analyse & Model',
    ],
    stemFields: [
      'Chemistry',
      'Engineering',
      'Physics',
      'Computer Science',
      'Mathematics',
    ],
    industries: ['Consulting', 'Technology', 'Energy', 'Semiconductors'],
    typicalTasks: [
      'Compare feasibility, maturity and adoption barriers',
      'Interview technical specialists and users',
      'Build a decision model and communicate uncertainty',
    ],
    projectExample:
      'Compare three low-power communications technologies for a remote sensor network, including deployment constraints and the evidence needed before a pilot.',
    skills: [
      'Scenario modelling',
      'Technical research',
      'Stakeholder interviews',
      'Commercial reasoning',
      'Decision writing',
    ],
    educationRoutes: [
      'STEM degree with an applied project',
      'Technology, research or consulting placement',
      'Entry-level strategy or innovation analyst role',
    ],
    postgraduateStudy:
      'Useful for highly specialised technology areas. Check the degree and experience required for each role.',
    exampleCompanyIds: ['cambridge-consultants', 'pa-consulting'],
    pathwaySteps: [
      {
        title: 'Consulting route',
        steps: [
          'STEM degree',
          'Technical case study or consulting placement',
          'Graduate analyst role',
        ],
      },
      {
        title: 'Industry route',
        steps: [
          'Research or engineering project',
          'Product or innovation placement',
          'Technology strategy analyst role',
        ],
      },
    ],
    competitiveness:
      'Use a worked example to show how your technical evidence led to a decision and what would change your recommendation.',
    relatedCareerIds: ['strategy-consultant', 'technology-consultant'],
    tags: ['Strategy', 'Innovation', 'Modelling'],
  },
  {
    id: 'industrial-supply-chain-analyst',
    slug: 'industrial-supply-chain-analyst',
    title: 'Industrial Supply Chain Analyst',
    summary:
      'Use data to improve the flow of materials and equipment through technical supply chains.',
    description:
      'Industrial supply chain analysts model demand, supplier performance and production constraints. Their recommendations help technical teams manage delays, quality and costs while meeting safety and reliability requirements.',
    workStyles: ['Analyse & Model', 'Build & Engineer'],
    stemFields: [
      'Engineering',
      'Mathematics',
      'Chemistry',
      'Materials Science',
      'Computer Science',
    ],
    industries: ['Energy', 'Advanced Materials', 'Chemicals', 'Semiconductors'],
    typicalTasks: [
      'Analyse lead times and supplier quality',
      'Build forecasts and test inventory scenarios',
      'Explain trade-offs to procurement and engineering teams',
    ],
    projectExample:
      'Model how a six-week delay in a specialised component would affect a manufacturing line, and compare alternative sourcing and inventory options.',
    skills: [
      'Forecasting',
      'Spreadsheet modelling',
      'Data cleaning',
      'Process mapping',
      'Stakeholder communication',
    ],
    educationRoutes: [
      'Degree in engineering, mathematics or a related quantitative subject',
      'Operations, procurement or manufacturing placement',
      'Graduate supply chain or operations analyst role',
    ],
    postgraduateStudy:
      'Operations research or supply chain study can help for specialist modelling roles. Many industrial placement and graduate roles accept a bachelor’s route.',
    exampleCompanyIds: ['edf-energy', 'solidigm'],
    pathwaySteps: [
      {
        title: 'Placement route',
        steps: [
          'Quantitative or engineering degree',
          'Supply chain industrial placement',
          'Graduate operations role',
        ],
      },
      {
        title: 'Analytics route',
        steps: [
          'STEM degree',
          'Forecasting or optimisation portfolio',
          'Industrial analyst role',
        ],
      },
    ],
    competitiveness:
      'Show that you can explain model assumptions and relate the numbers to real constraints on equipment, materials or quality.',
    relatedCareerIds: [
      'energy-analyst',
      'semiconductor-process-engineer',
    ],
    tags: ['Operations', 'Supply chain', 'Forecasting'],
  },
  {
    id: 'materials-scientist',
    slug: 'materials-scientist',
    title: 'Materials Scientist',
    summary:
      'Design, test and improve the materials behind cleaner energy, electronics and resilient products.',
    description:
      'Materials scientists connect chemistry, physics and engineering to understand why a material behaves as it does and how to make it perform better at scale.',
    workStyles: ['Discover & Research', 'Build & Engineer'],
    stemFields: ['Chemistry', 'Physics', 'Materials Science', 'Engineering'],
    industries: ['Advanced Materials', 'Energy', 'Semiconductors', 'Aerospace'],
    typicalTasks: [
      'Plan experiments and choose characterisation methods',
      'Interpret microscopy, thermal or mechanical data',
      'Work with engineers to translate evidence into a manufacturable product',
    ],
    projectExample:
      'Investigate why a battery coating degrades, compare candidate formulations and recommend a process change.',
    skills: [
      'Experimental design',
      'Materials characterisation',
      'Data interpretation',
      'Technical writing',
      'Cross-functional collaboration',
    ],
    educationRoutes: [
      'Materials science, chemistry, physics or engineering degree',
      'Industrial placement or substantial laboratory project',
      'Graduate materials, process or product-development role',
    ],
    postgraduateStudy:
      'Useful for research-intensive roles, but not universally required when a degree includes strong practical experience.',
    exampleCompanyIds: [
      'johnson-matthey',
      'saint-gobain',
      'rolls-royce',
      'sabic',
    ],
    pathwaySteps: [
      {
        title: 'Applied route',
        steps: [
          'Relevant STEM degree',
          'Industrial placement',
          'Graduate materials role',
        ],
      },
      {
        title: 'Research route',
        steps: [
          'Relevant STEM degree',
          'Research project or master’s',
          'R&D scientist role',
        ],
      },
    ],
    competitiveness:
      'Strong laboratory evidence and the ability to explain trade-offs make candidates more distinctive.',
    relatedCareerIds: [
      'battery-scientist',
      'semiconductor-process-engineer',
      'aerospace-engineer',
    ],
    tags: ['Chemistry', 'Materials Science', 'Discover & Research'],
  },
  {
    id: 'medicinal-chemist',
    slug: 'medicinal-chemist',
    title: 'Medicinal Chemist',
    summary: 'Design and refine molecules that could become new medicines.',
    description:
      'Medicinal chemists use organic chemistry, biological evidence and iterative design to improve how candidate molecules behave in the body.',
    workStyles: ['Discover & Research'],
    stemFields: ['Chemistry', 'Biology'],
    industries: ['Pharmaceuticals', 'Biotechnology'],
    typicalTasks: [
      'Design compounds against a biological target',
      'Plan and interpret synthesis and assay cycles',
      'Balance potency, selectivity, safety and developability',
    ],
    projectExample:
      'Redesign a promising molecule to improve metabolic stability without losing activity against its target.',
    skills: [
      'Organic synthesis',
      'Structure–activity reasoning',
      'Spectroscopy',
      'Scientific judgement',
      'Collaborative problem-solving',
    ],
    educationRoutes: [
      'Chemistry or medicinal chemistry degree',
      'Research project with substantial synthetic chemistry',
      'Entry through graduate research or postgraduate study',
    ],
    postgraduateStudy:
      'Often useful and frequently preferred for discovery-research roles; requirements vary by employer and level.',
    exampleCompanyIds: ['astrazeneca', 'gsk', 'pfizer', 'roche'],
    pathwaySteps: [
      {
        title: 'Industry route',
        steps: [
          'Chemistry degree',
          'Laboratory placement',
          'Graduate discovery role',
        ],
      },
      {
        title: 'Research route',
        steps: [
          'Chemistry degree',
          'PhD in synthesis or chemical biology',
          'Medicinal chemistry scientist',
        ],
      },
    ],
    competitiveness:
      'Depth in practical chemistry, careful record keeping and evidence of scientific curiosity are important.',
    relatedCareerIds: [
      'pharmaceutical-r-and-d-scientist',
      'biotech-researcher',
      'patent-attorney',
    ],
    tags: ['Chemistry', 'Pharmaceuticals', 'Discover & Research'],
  },
  {
    id: 'strategy-consultant',
    slug: 'strategy-consultant',
    title: 'Strategy Consultant',
    summary:
      'Turn complex evidence into decisions for organisations facing high-stakes choices.',
    description:
      'Strategy consultants frame ambiguous problems, analyse markets and operations, and communicate recommendations to senior decision-makers.',
    workStyles: ['Advise & Strategise', 'Analyse & Model'],
    stemFields: [
      'Chemistry',
      'Biology',
      'Physics',
      'Engineering',
      'Mathematics',
    ],
    industries: ['Consulting', 'Technology', 'Healthcare / MedTech', 'Energy'],
    typicalTasks: [
      'Structure an open-ended client question',
      'Interview specialists and analyse market data',
      'Synthesize findings into a clear recommendation',
    ],
    projectExample:
      'Assess whether an industrial company should enter a low-carbon materials market and how it could compete.',
    skills: [
      'Problem structuring',
      'Quantitative analysis',
      'Communication',
      'Commercial judgement',
      'Teamwork',
    ],
    educationRoutes: [
      'Any rigorous STEM degree can be relevant',
      'Case practice and evidence of leadership or problem-solving',
      'Internship, insight programme or direct graduate entry',
    ],
    postgraduateStudy:
      'Usually not required for generalist entry, though specialist advanced study can be valuable in technical practices.',
    exampleCompanyIds: [
      'mckinsey-and-company',
      'bcg',
      'bain-and-company',
      'strategyand',
    ],
    pathwaySteps: [
      {
        title: 'Direct route',
        steps: [
          'STEM degree',
          'Consulting insight or internship',
          'Graduate consultant',
        ],
      },
      {
        title: 'Expert route',
        steps: [
          'Advanced STEM study or industry role',
          'Develop sector expertise',
          'Specialist consulting entry',
        ],
      },
    ],
    competitiveness:
      'Selection often tests structured thinking, communication and comfort with unfamiliar business problems.',
    relatedCareerIds: [
      'technology-consultant',
      'energy-analyst',
      'technical-product-manager',
    ],
    tags: ['Advise & Strategise', 'Consulting', 'Commercial / Strategy'],
  },
  {
    id: 'technology-consultant',
    slug: 'technology-consultant',
    title: 'Technology Consultant',
    summary:
      'Help organisations choose, design and deliver technology-enabled change.',
    description:
      'Technology consultants bridge systems, users and organisational goals, from architecture and data strategy to implementation.',
    workStyles: ['Advise & Strategise', 'Build & Engineer'],
    stemFields: ['Computer Science', 'Engineering', 'Mathematics', 'Physics'],
    industries: ['Consulting', 'Technology'],
    typicalTasks: [
      'Map user and system requirements',
      'Evaluate solution options and delivery risks',
      'Coordinate technical teams and stakeholders',
    ],
    projectExample:
      'Design a data-platform roadmap for a healthcare organisation while protecting privacy and service continuity.',
    skills: [
      'Systems thinking',
      'Stakeholder communication',
      'Technical literacy',
      'Project delivery',
      'Risk analysis',
    ],
    educationRoutes: [
      'Computing, engineering or quantitative degree',
      'Technical project, placement or client-facing experience',
      'Graduate technology consulting or implementation role',
    ],
    postgraduateStudy:
      'Not generally required; relevant certifications may become useful in specialised practices.',
    exampleCompanyIds: ['accenture', 'deloitte', 'ibm', 'microsoft'],
    pathwaySteps: [
      {
        title: 'Consulting route',
        steps: [
          'Technical STEM degree',
          'Technology internship',
          'Graduate consultant',
        ],
      },
      {
        title: 'Delivery route',
        steps: [
          'Software or engineering role',
          'Own cross-team projects',
          'Move into technology advisory',
        ],
      },
    ],
    competitiveness:
      'Candidates stand out when they can connect technical detail to user and organisational outcomes.',
    relatedCareerIds: [
      'strategy-consultant',
      'data-scientist',
      'semiconductor-process-engineer',
    ],
    tags: ['Technology', 'Advise & Strategise', 'Computer Science'],
  },
  {
    id: 'patent-attorney',
    slug: 'patent-attorney',
    title: 'Patent Attorney',
    summary:
      'Use scientific understanding and legal reasoning to protect technical inventions.',
    description:
      'Patent attorneys work with inventors to assess novelty, draft patent applications and argue for protection before patent offices.',
    workStyles: ['Protect & Regulate', 'Teach & Communicate'],
    stemFields: [
      'Chemistry',
      'Biology',
      'Physics',
      'Engineering',
      'Computer Science',
    ],
    industries: [
      'Advanced Materials',
      'Pharmaceuticals',
      'Biotechnology',
      'Technology',
    ],
    typicalTasks: [
      'Interview inventors to understand an invention',
      'Research prior art and define protectable claims',
      'Respond to technical and legal objections',
    ],
    projectExample:
      'Draft and prosecute a patent covering a new catalyst while distinguishing it from published research.',
    skills: [
      'Technical comprehension',
      'Precise writing',
      'Analytical reasoning',
      'Client communication',
      'Attention to detail',
    ],
    educationRoutes: [
      'STEM degree aligned to a technical practice',
      'Trainee patent attorney role',
      'Professional examinations while employed',
    ],
    postgraduateStudy:
      'Not usually required, although a PhD can help in research-heavy chemistry and biotechnology practices.',
    exampleCompanyIds: ['gsk', 'siemens', 'apple'],
    pathwaySteps: [
      {
        title: 'Professional route',
        steps: [
          'STEM degree',
          'Trainee patent attorney',
          'Qualifying examinations',
        ],
      },
      {
        title: 'Research transition',
        steps: [
          'Postgraduate research',
          'Technology-transfer or IP exposure',
          'Patent profession',
        ],
      },
    ],
    competitiveness:
      'Clear technical writing and the ability to reason precisely are more important than prior legal study.',
    relatedCareerIds: [
      'medicinal-chemist',
      'scientific-publishing',
      'semiconductor-process-engineer',
    ],
    tags: ['Protect & Regulate', 'Chemistry', 'Technology'],
  },
  {
    id: 'semiconductor-process-engineer',
    slug: 'semiconductor-process-engineer',
    title: 'Semiconductor Process Engineer',
    summary:
      'Control the highly precise processes used to manufacture electronic devices.',
    description:
      'Process engineers improve yield, reliability and capability across deposition, lithography, etch, implantation and metrology steps.',
    workStyles: ['Build & Engineer', 'Analyse & Model'],
    stemFields: ['Physics', 'Materials Science', 'Engineering', 'Chemistry'],
    industries: ['Semiconductors'],
    typicalTasks: [
      'Monitor process data and investigate excursions',
      'Design controlled experiments on fabrication equipment',
      'Coordinate changes across process-integration and equipment teams',
    ],
    projectExample:
      'Identify the cause of a wafer-yield loss and validate a process window that restores performance.',
    skills: [
      'Statistical process control',
      'Experimental design',
      'Root-cause analysis',
      'Vacuum or plasma fundamentals',
      'Operational discipline',
    ],
    educationRoutes: [
      'Physics, materials, chemistry or engineering degree',
      'Cleanroom research or manufacturing placement',
      'Graduate process, equipment or yield role',
    ],
    postgraduateStudy:
      'Useful for advanced process development; manufacturing roles commonly recruit strong bachelor’s or master’s graduates.',
    exampleCompanyIds: ['asml', 'intel', 'tsmc', 'applied-materials'],
    pathwaySteps: [
      {
        title: 'Manufacturing route',
        steps: [
          'Relevant STEM degree',
          'Cleanroom or operations project',
          'Graduate process engineer',
        ],
      },
      {
        title: 'Development route',
        steps: [
          'Relevant STEM degree',
          'Master’s or PhD',
          'Process-development engineer',
        ],
      },
    ],
    competitiveness:
      'Practical problem-solving, statistical fluency and willingness to work close to manufacturing are valuable.',
    relatedCareerIds: [
      'materials-scientist',
      'data-scientist',
      'aerospace-engineer',
    ],
    tags: ['Physics', 'Semiconductors', 'Build & Engineer'],
  },
  {
    id: 'battery-scientist',
    slug: 'battery-scientist',
    title: 'Battery Scientist',
    summary:
      'Develop safer, longer-lasting materials and cells for electrified systems.',
    description:
      'Battery scientists study electrochemistry, materials interfaces and degradation to improve cells from laboratory scale through manufacturing.',
    workStyles: ['Discover & Research', 'Build & Engineer'],
    stemFields: ['Chemistry', 'Materials Science', 'Engineering', 'Physics'],
    industries: ['Energy', 'Advanced Materials', 'Climate & Sustainability'],
    typicalTasks: [
      'Formulate and test electrode or electrolyte materials',
      'Analyse cycling and failure data',
      'Collaborate on scale-up, safety and manufacturing constraints',
    ],
    projectExample:
      'Compare electrolyte additives and use diagnostic data to explain improvements in fast-charging performance.',
    skills: [
      'Electrochemistry',
      'Cell testing',
      'Materials analysis',
      'Data interpretation',
      'Safety awareness',
    ],
    educationRoutes: [
      'Chemistry, materials or chemical engineering degree',
      'Electrochemistry research project or industrial placement',
      'Battery R&D, test or process role',
    ],
    postgraduateStudy:
      'Often useful for cell-chemistry research; test and process roles may be accessible without it.',
    exampleCompanyIds: ['johnson-matthey', 'basf', 'siemens-energy'],
    pathwaySteps: [
      {
        title: 'Product route',
        steps: [
          'Relevant STEM degree',
          'Battery project or placement',
          'Cell test or development role',
        ],
      },
      {
        title: 'Research route',
        steps: [
          'Relevant STEM degree',
          'Electrochemistry PhD',
          'Battery scientist',
        ],
      },
    ],
    competitiveness:
      'Hands-on cell work and the ability to link electrochemistry to engineering constraints are strong differentiators.',
    relatedCareerIds: [
      'materials-scientist',
      'energy-analyst',
      'sustainability-consultant',
    ],
    tags: ['Chemistry', 'Energy', 'Discover & Research'],
  },
  {
    id: 'biotech-researcher',
    slug: 'biotech-researcher',
    title: 'Biotech Researcher',
    summary:
      'Use biological systems to create new therapies, diagnostics and tools.',
    description:
      'Biotech researchers design experiments around cells, proteins, genes or biological pathways and translate results into development choices.',
    workStyles: ['Discover & Research'],
    stemFields: ['Biology', 'Chemistry', 'Medicine'],
    industries: ['Biotechnology', 'Pharmaceuticals', 'Healthcare / MedTech'],
    typicalTasks: [
      'Develop and validate biological assays',
      'Interpret experimental variability and controls',
      'Collaborate with computational, clinical or process teams',
    ],
    projectExample:
      'Build an assay to test whether a candidate therapy changes a disease-relevant cellular pathway.',
    skills: [
      'Cell or molecular biology',
      'Experimental controls',
      'Data interpretation',
      'Laboratory quality',
      'Scientific communication',
    ],
    educationRoutes: [
      'Biology, biochemistry or related degree',
      'Substantial laboratory research project',
      'Research assistant, associate scientist or postgraduate route',
    ],
    postgraduateStudy:
      'Common for independent research roles; some associate positions recruit bachelor’s or master’s graduates.',
    exampleCompanyIds: ['amgen', 'moderna', 'biontech', 'illumina'],
    pathwaySteps: [
      {
        title: 'Associate route',
        steps: [
          'Life-science degree',
          'Research placement',
          'Associate scientist',
        ],
      },
      {
        title: 'Scientist route',
        steps: [
          'Life-science degree',
          'PhD or research master’s',
          'Research scientist',
        ],
      },
    ],
    competitiveness:
      'Employers look for experimental reliability, good controls and a realistic understanding of research uncertainty.',
    relatedCareerIds: [
      'medicinal-chemist',
      'pharmaceutical-r-and-d-scientist',
      'data-scientist',
    ],
    tags: ['Biology', 'Biotechnology', 'Discover & Research'],
  },
  {
    id: 'data-scientist',
    slug: 'data-scientist',
    title: 'Data Scientist',
    summary:
      'Use data, statistics and computation to answer consequential questions.',
    description:
      'Data scientists formulate analytical questions, build models and communicate what the evidence can—and cannot—support.',
    workStyles: ['Analyse & Model', 'Build & Engineer'],
    stemFields: ['Mathematics', 'Computer Science', 'Physics', 'Engineering'],
    industries: [
      'Technology',
      'Healthcare / MedTech',
      'Energy',
      'Climate & Sustainability',
    ],
    typicalTasks: [
      'Clean and explore complex datasets',
      'Develop and evaluate statistical or machine-learning models',
      'Translate results for technical and non-technical decision-makers',
    ],
    projectExample:
      'Forecast equipment failure while designing evaluation criteria that reflect operational costs and false alarms.',
    skills: [
      'Statistics',
      'Programming',
      'Model evaluation',
      'Data communication',
      'Domain reasoning',
    ],
    educationRoutes: [
      'Quantitative STEM degree',
      'Portfolio or research project using real data',
      'Graduate data, analytics or research role',
    ],
    postgraduateStudy:
      'Helpful for research-heavy specialisms but not mandatory when candidates demonstrate strong applied work.',
    exampleCompanyIds: ['google', 'microsoft', 'palantir', 'siemens'],
    pathwaySteps: [
      {
        title: 'Applied route',
        steps: [
          'Quantitative degree',
          'Data project or internship',
          'Graduate data scientist',
        ],
      },
      {
        title: 'Research route',
        steps: [
          'Quantitative degree',
          'Advanced study in statistics or ML',
          'Research data scientist',
        ],
      },
    ],
    competitiveness:
      'Strong candidates explain assumptions, uncertainty and impact—not only model accuracy.',
    relatedCareerIds: [
      'energy-analyst',
      'technology-consultant',
      'technical-product-manager',
    ],
    tags: ['Analyse & Model', 'Mathematics', 'Technology'],
  },
  {
    id: 'sustainability-consultant',
    slug: 'sustainability-consultant',
    title: 'Sustainability Consultant',
    summary:
      'Help organisations turn climate and environmental evidence into credible action.',
    description:
      'Sustainability consultants analyse footprints, technologies, regulation and transition plans while testing whether proposed action is feasible.',
    workStyles: ['Advise & Strategise', 'Protect & Regulate'],
    stemFields: [
      'Environmental / Earth Science',
      'Engineering',
      'Chemistry',
      'Physics',
    ],
    industries: ['Climate & Sustainability', 'Energy', 'Consulting'],
    typicalTasks: [
      'Build emissions or resource baselines',
      'Assess transition options and implementation barriers',
      'Develop evidence-backed targets and plans',
    ],
    projectExample:
      'Compare decarbonisation pathways for an industrial site, including technical feasibility, cost and delivery risk.',
    skills: [
      'Systems thinking',
      'Carbon accounting',
      'Technical research',
      'Stakeholder facilitation',
      'Clear reporting',
    ],
    educationRoutes: [
      'Environmental science, engineering or related degree',
      'Climate, operations or consulting experience',
      'Graduate sustainability or climate advisory role',
    ],
    postgraduateStudy:
      'Can deepen specialist credibility but is not universally required.',
    exampleCompanyIds: ['deloitte', 'bcg', 'masdar', 'orsted'],
    pathwaySteps: [
      {
        title: 'Advisory route',
        steps: [
          'Relevant STEM degree',
          'Sustainability internship',
          'Climate consultant',
        ],
      },
      {
        title: 'Industry route',
        steps: [
          'Engineering or operations role',
          'Own environmental projects',
          'Move into transition strategy',
        ],
      },
    ],
    competitiveness:
      'Practical delivery evidence and careful use of claims matter in a field vulnerable to superficial analysis.',
    relatedCareerIds: [
      'energy-analyst',
      'strategy-consultant',
      'battery-scientist',
    ],
    tags: [
      'Climate & Sustainability',
      'Advise & Strategise',
      'Environmental / Earth Science',
    ],
  },
  {
    id: 'energy-analyst',
    slug: 'energy-analyst',
    title: 'Energy Systems Analyst',
    summary:
      'Model technologies, infrastructure and policy across a changing energy system.',
    description:
      'Energy systems analysts combine quantitative work with technology and operational knowledge to inform projects, system planning and policy.',
    workStyles: ['Analyse & Model', 'Advise & Strategise'],
    stemFields: [
      'Engineering',
      'Physics',
      'Mathematics',
      'Environmental / Earth Science',
    ],
    industries: ['Energy', 'Climate & Sustainability'],
    typicalTasks: [
      'Build demand, performance or project models',
      'Track policy and technology changes',
      'Explain scenarios and uncertainty to decision-makers',
    ],
    projectExample:
      'Model the performance of a storage project under different demand and degradation assumptions.',
    skills: [
      'Modelling',
      'Energy-system literacy',
      'Scenario analysis',
      'Research',
      'Decision communication',
    ],
    educationRoutes: [
      'Quantitative STEM degree',
      'Energy project, society work or internship',
      'Analyst role in industry, consulting or policy',
    ],
    postgraduateStudy:
      'Useful for technical modelling or policy specialisms; many graduate roles accept strong first degrees.',
    exampleCompanyIds: ['shell', 'bp', 'equinor', 'taqa'],
    pathwaySteps: [
      {
        title: 'Industry route',
        steps: [
          'Quantitative STEM degree',
          'Energy internship',
          'Graduate analyst',
        ],
      },
      {
        title: 'Policy route',
        steps: [
          'STEM degree',
          'Energy-systems master’s',
          'Policy or systems analyst',
        ],
      },
    ],
    competitiveness:
      'Candidates need quantitative credibility and curiosity about how technology, policy and physical assets interact.',
    relatedCareerIds: [
      'sustainability-consultant',
      'technical-product-manager',
      'data-scientist',
    ],
    tags: ['Energy', 'Analyse & Model', 'Engineering'],
  },
  {
    id: 'scientific-publishing',
    slug: 'scientific-publishing',
    title: 'Scientific Publishing',
    summary: 'Shape rigorous research into clear, trusted communication.',
    description:
      'Scientific editors, writers and publishing specialists evaluate evidence, improve manuscripts and help research reach the right audience.',
    workStyles: ['Teach & Communicate', 'Protect & Regulate'],
    stemFields: ['Chemistry', 'Biology', 'Physics', 'Medicine'],
    industries: ['Technology', 'Pharmaceuticals', 'Biotechnology'],
    typicalTasks: [
      'Assess manuscripts for scope and quality',
      'Coordinate peer review and editorial decisions',
      'Commission or edit explanatory scientific content',
    ],
    projectExample:
      'Guide a complex interdisciplinary paper through review while helping authors clarify evidence and limitations.',
    skills: [
      'Scientific reading',
      'Editing',
      'Argument evaluation',
      'Project management',
      'Author communication',
    ],
    educationRoutes: [
      'STEM degree with substantial reading and writing',
      'University publishing, outreach or editorial experience',
      'Editorial assistant, science writer or communications role',
    ],
    postgraduateStudy:
      'Often useful for research journals but less essential in broader science communication and production roles.',
    exampleCompanyIds: [],
    pathwaySteps: [
      {
        title: 'Editorial route',
        steps: [
          'STEM degree',
          'Writing or journal experience',
          'Editorial assistant',
        ],
      },
      {
        title: 'Research transition',
        steps: [
          'Postgraduate research',
          'Editing and outreach portfolio',
          'Scientific editor',
        ],
      },
    ],
    competitiveness:
      'A strong writing portfolio and evidence of judgement across unfamiliar science are important.',
    relatedCareerIds: [
      'patent-attorney',
      'biotech-researcher',
      'pharmaceutical-r-and-d-scientist',
    ],
    tags: ['Teach & Communicate', 'Research', 'Science'],
  },
  {
    id: 'technical-product-manager',
    slug: 'technical-product-manager',
    title: 'Technical Product Manager',
    summary:
      'Turn user needs and technical possibilities into a focused product direction.',
    description:
      'Technical product managers connect scientists, engineers, designers and users to decide what to build, why it matters and how to learn from delivery.',
    workStyles: ['Commercialise & Grow', 'Advise & Strategise'],
    stemFields: [
      'Engineering',
      'Computer Science',
      'Physics',
      'Mathematics',
      'Biology',
      'Chemistry',
    ],
    industries: [
      'Technology',
      'Healthcare / MedTech',
      'Climate & Sustainability',
      'Semiconductors',
    ],
    typicalTasks: [
      'Translate user problems into product priorities',
      'Work with technical teams to compare trade-offs',
      'Define evidence for whether a product is useful',
    ],
    projectExample:
      'Shape the first deployment of a scientific data platform by balancing researcher needs, technical constraints and responsible adoption.',
    skills: [
      'Product judgement',
      'Technical communication',
      'User research',
      'Prioritisation',
      'Cross-functional leadership',
    ],
    educationRoutes: [
      'Rigorous STEM degree',
      'Technical project, research or product experience',
      'Associate product or technical programme role',
    ],
    postgraduateStudy:
      'Usually optional; domain-heavy products may value advanced scientific or engineering experience.',
    exampleCompanyIds: [
      'microsoft',
      'siemens',
      'medtronic',
      'thermo-fisher-scientific',
    ],
    pathwaySteps: [
      {
        title: 'Technical route',
        steps: [
          'STEM degree',
          'Engineering or research role',
          'Move into product ownership',
        ],
      },
      {
        title: 'Product route',
        steps: [
          'STEM degree',
          'Product internship or project',
          'Associate product manager',
        ],
      },
    ],
    competitiveness:
      'Strong candidates show that they can make decisions with incomplete evidence and bring technical and non-technical teams together.',
    relatedCareerIds: [
      'technology-consultant',
      'strategy-consultant',
      'data-scientist',
    ],
    tags: ['Commercialise & Grow', 'Technology', 'Product'],
  },
  {
    id: 'pharmaceutical-r-and-d-scientist',
    slug: 'pharmaceutical-r-and-d-scientist',
    title: 'Pharmaceutical R&D Scientist',
    summary:
      'Develop evidence that moves a potential medicine from idea toward patients.',
    description:
      'Pharmaceutical R&D spans target discovery, preclinical studies, formulation, clinical development and analytical control.',
    workStyles: ['Discover & Research', 'Treat & Care'],
    stemFields: ['Biology', 'Chemistry', 'Medicine'],
    industries: ['Pharmaceuticals', 'Biotechnology', 'Healthcare / MedTech'],
    typicalTasks: [
      'Design studies around a development question',
      'Interpret evidence from multiple disciplines',
      'Document decisions under rigorous quality standards',
    ],
    projectExample:
      'Design a study package to understand a candidate medicine’s exposure, activity and safety signals.',
    skills: [
      'Experimental design',
      'Drug-development literacy',
      'Data integrity',
      'Cross-disciplinary teamwork',
      'Scientific judgement',
    ],
    educationRoutes: [
      'Life-science, chemistry or pharmacy degree',
      'Research project or industry placement',
      'Associate scientist, development scientist or postgraduate route',
    ],
    postgraduateStudy:
      'Role-dependent: common in discovery research, less universal across development, operations and analytical functions.',
    exampleCompanyIds: ['astrazeneca', 'gsk', 'roche', 'novartis'],
    pathwaySteps: [
      {
        title: 'Development route',
        steps: [
          'Relevant STEM degree',
          'Industry placement',
          'Graduate development scientist',
        ],
      },
      {
        title: 'Discovery route',
        steps: [
          'Relevant STEM degree',
          'PhD or research master’s',
          'Discovery scientist',
        ],
      },
    ],
    competitiveness:
      'Candidates need rigorous evidence handling and an understanding that drug development is collaborative and regulated.',
    relatedCareerIds: [
      'medicinal-chemist',
      'biotech-researcher',
      'patent-attorney',
    ],
    tags: ['Pharmaceuticals', 'Discover & Research', 'Biology'],
  },
  {
    id: 'aerospace-engineer',
    slug: 'aerospace-engineer',
    title: 'Aerospace Engineer',
    summary:
      'Design and assure aircraft, propulsion, space and complex flight systems.',
    description:
      'Aerospace engineers apply mechanics, materials, control, electronics and systems thinking under demanding safety constraints.',
    workStyles: ['Build & Engineer', 'Analyse & Model'],
    stemFields: [
      'Engineering',
      'Physics',
      'Materials Science',
      'Computer Science',
    ],
    industries: ['Aerospace'],
    typicalTasks: [
      'Model loads, performance or system behaviour',
      'Design components and define verification evidence',
      'Investigate test results and manage technical risk',
    ],
    projectExample:
      'Evaluate a propulsion component against thermal, structural and reliability requirements before a design review.',
    skills: [
      'Engineering analysis',
      'Systems thinking',
      'Verification and testing',
      'Technical communication',
      'Safety awareness',
    ],
    educationRoutes: [
      'Aerospace, mechanical, electrical or systems engineering degree',
      'Design team, research project or industrial placement',
      'Graduate design, systems, test or manufacturing role',
    ],
    postgraduateStudy:
      'Useful for specialised aerodynamics, propulsion or research; not required for many accredited graduate routes.',
    exampleCompanyIds: ['airbus', 'rolls-royce', 'safran'],
    pathwaySteps: [
      {
        title: 'Design route',
        steps: [
          'Engineering degree',
          'Design project or placement',
          'Graduate engineer',
        ],
      },
      {
        title: 'Systems route',
        steps: [
          'Physics or engineering degree',
          'Modelling and requirements experience',
          'Systems engineer',
        ],
      },
    ],
    competitiveness:
      'Evidence of disciplined design choices, teamwork and verification matters more than enthusiasm alone.',
    relatedCareerIds: [
      'materials-scientist',
      'semiconductor-process-engineer',
      'data-scientist',
    ],
    tags: ['Aerospace', 'Build & Engineer', 'Engineering'],
  },
];

export const careerCrossovers: CareerCrossover[] = [
  {
    from: 'Biology',
    to: 'Technology Consultant',
    careerSlug: 'technology-consultant',
    reason: 'Domain knowledge helps teams improve health and research systems.',
  },
  {
    from: 'Biology',
    to: 'Patent Attorney',
    careerSlug: 'patent-attorney',
    reason:
      'Scientific interpretation supports protection of life-science inventions.',
  },
  {
    from: 'Biology',
    to: 'Scientific Publishing',
    careerSlug: 'scientific-publishing',
    reason:
      'Evidence appraisal becomes clear, accurate scientific communication.',
  },
  {
    from: 'Chemistry',
    to: 'Patent Attorney',
    careerSlug: 'patent-attorney',
    reason: 'Technical evidence becomes defensible intellectual property.',
  },
  {
    from: 'Chemistry',
    to: 'Semiconductor Process Engineer',
    careerSlug: 'semiconductor-process-engineer',
    reason: 'Surface chemistry and process control underpin chip fabrication.',
  },
  {
    from: 'Chemistry',
    to: 'Sustainability Consultant',
    careerSlug: 'sustainability-consultant',
    reason:
      'Chemical insight strengthens materials, emissions and product assessments.',
  },
  {
    from: 'Computer Science',
    to: 'Biotech Researcher',
    careerSlug: 'biotech-researcher',
    reason:
      'Computational methods reveal patterns in biological experiments and data.',
  },
  {
    from: 'Computer Science',
    to: 'Energy Systems Analyst',
    careerSlug: 'energy-analyst',
    reason:
      'Optimisation and software skills help model complex energy networks.',
  },
  {
    from: 'Computer Science',
    to: 'Patent Attorney',
    careerSlug: 'patent-attorney',
    reason:
      'Technical fluency helps explain and protect software-led inventions.',
  },
  {
    from: 'Engineering',
    to: 'Technical Product Manager',
    careerSlug: 'technical-product-manager',
    reason: 'Systems thinking becomes product direction and delivery.',
  },
  {
    from: 'Engineering',
    to: 'Strategy Consultant',
    careerSlug: 'strategy-consultant',
    reason:
      'Structured problem-solving supports operational and technology decisions.',
  },
  {
    from: 'Engineering',
    to: 'Scientific Publishing',
    careerSlug: 'scientific-publishing',
    reason:
      'Technical judgement transfers to specialist editing and communication.',
  },
  {
    from: 'Environmental / Earth Science',
    to: 'Data Scientist',
    careerSlug: 'data-scientist',
    reason:
      'Spatial and observational datasets reward strong analytical thinking.',
  },
  {
    from: 'Environmental / Earth Science',
    to: 'Energy Systems Analyst',
    careerSlug: 'energy-analyst',
    reason: 'Earth-system context informs practical energy transition choices.',
  },
  {
    from: 'Environmental / Earth Science',
    to: 'Technology Consultant',
    careerSlug: 'technology-consultant',
    reason:
      'Environmental expertise can shape monitoring and reporting platforms.',
  },
  {
    from: 'Physics',
    to: 'Semiconductor Process Engineer',
    careerSlug: 'semiconductor-process-engineer',
    reason: 'Measurement and modelling meet precision manufacturing.',
  },
  {
    from: 'Physics',
    to: 'Technical Product Manager',
    careerSlug: 'technical-product-manager',
    reason:
      'Model-based thinking helps translate complex technology into priorities.',
  },
  {
    from: 'Physics',
    to: 'Patent Attorney',
    careerSlug: 'patent-attorney',
    reason:
      'First-principles reasoning supports scrutiny of advanced inventions.',
  },
  {
    from: 'Mathematics',
    to: 'Data Scientist',
    careerSlug: 'data-scientist',
    reason: 'Abstract reasoning becomes evidence for practical decisions.',
  },
  {
    from: 'Mathematics',
    to: 'Technology Consultant',
    careerSlug: 'technology-consultant',
    reason:
      'Logical decomposition helps organisations design better digital systems.',
  },
  {
    from: 'Mathematics',
    to: 'Energy Systems Analyst',
    careerSlug: 'energy-analyst',
    reason:
      'Optimisation and uncertainty analysis guide network and market decisions.',
  },
  {
    from: 'Materials Science',
    to: 'Battery Scientist',
    careerSlug: 'battery-scientist',
    reason: 'Structure–property thinking powers energy technology.',
  },
  {
    from: 'Materials Science',
    to: 'Aerospace Engineer',
    careerSlug: 'aerospace-engineer',
    reason:
      'Materials performance is central to safe, efficient flight systems.',
  },
  {
    from: 'Materials Science',
    to: 'Patent Attorney',
    careerSlug: 'patent-attorney',
    reason:
      'Specialist knowledge helps assess novel compositions and processes.',
  },
  {
    from: 'Medicine',
    to: 'Technology Consultant',
    careerSlug: 'technology-consultant',
    reason:
      'Clinical context helps digital teams solve the right healthcare problems.',
  },
  {
    from: 'Medicine',
    to: 'Technical Product Manager',
    careerSlug: 'technical-product-manager',
    reason:
      'User needs and safety judgement can guide health-product delivery.',
  },
  {
    from: 'Medicine',
    to: 'Scientific Publishing',
    careerSlug: 'scientific-publishing',
    reason:
      'Clinical evidence skills translate into rigorous medical communication.',
  },
];
