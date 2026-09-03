import type { Industry } from './types';
import { industryDepth } from './industry-depth.ts';

type IndustrySeed = Omit<
  Industry,
  | 'subsectors'
  | 'keyTechnologies'
  | 'careerFunctions'
  | 'backgroundFits'
  | 'exampleProjects'
  | 'studentEntryPoints'
> & {
  subsectors: string[];
  keyTechnologies: string[];
  careerFunctions: string[];
};

const industrySeeds: IndustrySeed[] = [
  {
    id: 'advanced-materials',
    slug: 'advanced-materials',
    name: 'Advanced Materials',
    summary:
      'Designing materials with tuned electrical, mechanical, optical and chemical performance.',
    description:
      'Advanced-materials teams connect structure, processing and performance across laboratories, modelling, scale-up and manufacturing.',
    whyItMatters:
      'Better materials enable cleaner energy, safer transport, durable infrastructure and more capable electronics.',
    stemFields: ['Materials Science', 'Chemistry', 'Physics', 'Engineering'],
    careerIds: [
      'materials-scientist',
      'battery-scientist',
      'semiconductor-process-engineer',
    ],
    companyIds: ['johnson-matthey', 'saint-gobain', 'corning', 'basf'],
    subsectors: [
      'Functional materials',
      'Composites',
      'Coatings',
      'Ceramics and glass',
      'Materials characterisation',
    ],
    keyTechnologies: [
      'High-throughput experimentation',
      'Advanced microscopy',
      'Computational materials discovery',
      'Circular materials',
    ],
    careerFunctions: [
      'Research & Development',
      'Engineering',
      'Manufacturing',
      'Quality and regulation',
    ],
    relatedInsightIds: ['semiconductor-engineering', 'climate-entry'],
    tags: ['Materials Science', 'Chemistry', 'Manufacturing'],
  },
  {
    id: 'aerospace',
    slug: 'aerospace',
    name: 'Aerospace',
    summary:
      'Engineering safe aircraft, propulsion and civil space systems.',
    description:
      'Civil aerospace brings together structures, aerodynamics, propulsion, avionics, maintenance and tightly controlled manufacturing.',
    whyItMatters:
      'Reliable flight and space science depend on disciplined engineering, verification and long-term operational learning.',
    stemFields: [
      'Engineering',
      'Physics',
      'Materials Science',
      'Computer Science',
    ],
    careerIds: [
      'aerospace-engineer',
      'materials-scientist',
      'data-scientist',
      'technical-product-manager',
    ],
    companyIds: ['airbus', 'rolls-royce', 'safran'],
    subsectors: [
      'Commercial aviation',
      'Civil propulsion',
      'Space science systems',
      'Avionics',
      'Maintenance and manufacturing',
    ],
    keyTechnologies: [
      'Sustainable aviation fuels',
      'Electric propulsion',
      'Digital twins',
      'Lightweight composites',
    ],
    careerFunctions: [
      'Design engineering',
      'Systems and safety',
      'Manufacturing',
      'Maintenance',
      'Data and software',
    ],
    relatedInsightIds: ['industrial-placement', 'technical-product'],
    tags: ['Engineering', 'Physics', 'Civil aerospace'],
  },
  {
    id: 'biotechnology',
    slug: 'biotechnology',
    name: 'Biotechnology',
    summary:
      'Using biological systems to create medicines, diagnostics, tools and sustainable processes.',
    description:
      'Biotechnology combines experimental biology, computation, engineering and regulated development from discovery through production.',
    whyItMatters:
      'Biological insight can improve health, food systems, research tools and lower-impact manufacturing.',
    stemFields: [
      'Biology',
      'Medicine',
      'Chemistry',
      'Computer Science',
      'Engineering',
    ],
    careerIds: [
      'biotech-researcher',
      'pharmaceutical-r-and-d-scientist',
      'data-scientist',
      'technical-product-manager',
    ],
    companyIds: ['amgen', 'moderna', 'illumina', 'biontech'],
    subsectors: [
      'Therapeutics',
      'Genomics',
      'Diagnostics',
      'Bioprocessing',
      'Research tools',
    ],
    keyTechnologies: [
      'Gene editing',
      'Single-cell analysis',
      'Machine learning for biology',
      'Continuous bioprocessing',
    ],
    careerFunctions: [
      'Research & Development',
      'Data science',
      'Bioprocess engineering',
      'Clinical development',
      'Regulation',
    ],
    relatedInsightIds: ['life-science-beyond-lab', 'first-research-placement'],
    tags: ['Biology', 'Healthcare / MedTech', 'Research'],
  },
  {
    id: 'chemicals',
    slug: 'chemicals',
    name: 'Chemicals',
    summary:
      'Transforming raw materials into products and processes used across modern industry.',
    description:
      'Chemical-sector work spans molecular design, process engineering, manufacturing, safety, quality and lower-impact production.',
    whyItMatters:
      'Chemical processes underpin medicines, electronics, construction, food systems and climate technology.',
    stemFields: [
      'Chemistry',
      'Engineering',
      'Materials Science',
      'Environmental / Earth Science',
    ],
    careerIds: [
      'materials-scientist',
      'medicinal-chemist',
      'sustainability-consultant',
      'patent-attorney',
    ],
    companyIds: ['basf', 'evonik', 'ineos', 'johnson-matthey'],
    subsectors: [
      'Specialty chemicals',
      'Process technology',
      'Catalysis',
      'Formulation',
      'Industrial biotechnology',
    ],
    keyTechnologies: [
      'Process intensification',
      'Electrification',
      'Green chemistry',
      'Advanced catalysis',
    ],
    careerFunctions: [
      'Research & Development',
      'Process engineering',
      'Operations',
      'Safety and regulation',
      'Technical commercialisation',
    ],
    relatedInsightIds: ['climate-entry', 'career-experiments'],
    tags: ['Chemistry', 'Engineering', 'Manufacturing'],
  },
  {
    id: 'climate-sustainability',
    slug: 'climate-sustainability',
    name: 'Climate & Sustainability',
    summary:
      'Turning scientific evidence into lower-impact technologies, systems and operations.',
    description:
      'Climate work connects environmental analysis with engineering, data, policy, implementation and the operation of physical systems.',
    whyItMatters:
      'Decarbonisation and adaptation require people who can move from measurement to practical change.',
    stemFields: [
      'Environmental / Earth Science',
      'Engineering',
      'Chemistry',
      'Physics',
      'Mathematics',
    ],
    careerIds: [
      'sustainability-consultant',
      'battery-scientist',
      'energy-analyst',
      'data-scientist',
    ],
    companyIds: ['orsted', 'vestas', 'climeworks', 'carbon-clean'],
    subsectors: [
      'Climate technology',
      'Carbon management',
      'Renewable systems',
      'Environmental analysis',
      'Adaptation',
    ],
    keyTechnologies: [
      'Carbon capture',
      'Remote sensing',
      'Life-cycle assessment',
      'Grid flexibility',
    ],
    careerFunctions: [
      'Engineering',
      'Environmental analysis',
      'Data and modelling',
      'Policy',
      'Implementation and operations',
    ],
    relatedInsightIds: ['climate-entry', 'data-across-sectors'],
    tags: ['Climate', 'Sustainability', 'Engineering'],
  },
  {
    id: 'consulting',
    slug: 'consulting',
    name: 'Consulting',
    summary:
      'Helping organisations make and implement decisions using structured evidence.',
    description:
      'STEM graduates contribute technical depth, quantitative reasoning and systems thinking to strategy, technology and operational questions.',
    whyItMatters:
      'Complex science and technology decisions need people who can connect evidence, trade-offs and action.',
    stemFields: [
      'Engineering',
      'Computer Science',
      'Mathematics',
      'Physics',
      'Biology',
      'Chemistry',
    ],
    careerIds: [
      'strategy-consultant',
      'technology-consultant',
      'sustainability-consultant',
      'technical-product-manager',
    ],
    companyIds: ['mckinsey-and-company', 'bcg', 'deloitte', 'accenture'],
    subsectors: [
      'Technology consulting',
      'Operations',
      'Science and healthcare advisory',
      'Sustainability',
      'Public-sector transformation',
    ],
    keyTechnologies: [
      'Digital twins',
      'Cloud platforms',
      'Advanced analytics',
      'Decision-support systems',
    ],
    careerFunctions: [
      'Problem structuring',
      'Technology delivery',
      'Operations',
      'Scientific advisory',
      'Change implementation',
    ],
    relatedInsightIds: ['career-experiments', 'technical-product'],
    tags: ['Consulting', 'Strategy', 'Technology'],
  },
  {
    id: 'energy',
    slug: 'energy',
    name: 'Energy',
    summary:
      'Engineering, operating and improving the systems that generate, move and store energy.',
    description:
      'The sector spans power generation, networks, storage, industrial energy, project delivery and the transition to lower-carbon systems.',
    whyItMatters:
      'Reliable, affordable and lower-impact energy is foundational to homes, healthcare, transport and industry.',
    stemFields: [
      'Engineering',
      'Physics',
      'Chemistry',
      'Environmental / Earth Science',
      'Mathematics',
    ],
    careerIds: [
      'energy-analyst',
      'battery-scientist',
      'materials-scientist',
      'sustainability-consultant',
    ],
    companyIds: ['siemens-energy', 'equinor', 'orsted', 'taqa'],
    subsectors: [
      'Power generation',
      'Networks and grids',
      'Energy storage',
      'Industrial energy',
      'Project development',
    ],
    keyTechnologies: [
      'Long-duration storage',
      'Grid modelling',
      'Hydrogen systems',
      'Advanced power electronics',
    ],
    careerFunctions: [
      'Engineering',
      'Operations',
      'Energy-systems analysis',
      'Project development',
      'Sustainability',
    ],
    relatedInsightIds: ['climate-entry', 'industrial-placement'],
    tags: ['Energy', 'Engineering', 'Systems'],
  },
  {
    id: 'healthcare-medtech',
    slug: 'healthcare-medtech',
    name: 'Healthcare / MedTech',
    summary:
      'Building devices, diagnostics and digital systems that support safer care.',
    description:
      'MedTech combines clinical needs with engineering, physics, biology, software, quality and regulation.',
    whyItMatters:
      'Good healthcare technology can improve diagnosis, treatment, accessibility and the daily work of care teams.',
    stemFields: [
      'Medicine',
      'Biology',
      'Engineering',
      'Physics',
      'Computer Science',
    ],
    careerIds: [
      'pharmaceutical-r-and-d-scientist',
      'biotech-researcher',
      'data-scientist',
      'technical-product-manager',
    ],
    companyIds: [
      'medtronic',
      'ge-healthcare',
      'siemens-healthineers',
      'philips',
    ],
    subsectors: [
      'Medical devices',
      'Diagnostics',
      'Imaging',
      'Digital health',
      'Clinical engineering',
    ],
    keyTechnologies: [
      'Medical imaging',
      'Biosensors',
      'Robotics',
      'Responsible clinical AI',
    ],
    careerFunctions: [
      'Product development',
      'Clinical science',
      'Engineering',
      'Data science',
      'Quality and regulation',
    ],
    relatedInsightIds: ['medtech-careers', 'life-science-beyond-lab'],
    tags: ['Healthcare / MedTech', 'Engineering', 'Medicine'],
  },
  {
    id: 'pharmaceuticals',
    slug: 'pharmaceuticals',
    name: 'Pharmaceuticals',
    summary: 'Discovering, developing and reliably producing medicines.',
    description:
      'Pharmaceutical work connects molecular and biological research with clinical evidence, manufacturing, quality and regulation.',
    whyItMatters:
      'Turning a scientific idea into a safe medicine requires many disciplines and years of coordinated evidence.',
    stemFields: [
      'Biology',
      'Chemistry',
      'Medicine',
      'Engineering',
      'Computer Science',
    ],
    careerIds: [
      'medicinal-chemist',
      'pharmaceutical-r-and-d-scientist',
      'biotech-researcher',
      'patent-attorney',
    ],
    companyIds: ['astrazeneca', 'gsk', 'roche', 'novartis'],
    subsectors: [
      'Discovery research',
      'Translational science',
      'Clinical development',
      'Manufacturing',
      'Regulatory science',
    ],
    keyTechnologies: [
      'Structure-based design',
      'Biomarkers',
      'Continuous manufacturing',
      'Clinical data platforms',
    ],
    careerFunctions: [
      'Research & Development',
      'Clinical development',
      'Manufacturing',
      'Quality',
      'Regulation',
    ],
    relatedInsightIds: ['life-science-beyond-lab', 'first-research-placement'],
    tags: ['Pharmaceuticals', 'Biology', 'Chemistry'],
  },
  {
    id: 'semiconductors',
    slug: 'semiconductors',
    name: 'Semiconductors',
    summary:
      'Creating the materials, processes and systems behind modern electronics.',
    description:
      'Semiconductor teams combine physics, materials, electrical engineering, software, process control and high-precision manufacturing.',
    whyItMatters:
      'Chips underpin computing, communications, healthcare, transport, energy systems and scientific instruments.',
    stemFields: [
      'Physics',
      'Engineering',
      'Materials Science',
      'Computer Science',
      'Chemistry',
    ],
    careerIds: [
      'semiconductor-process-engineer',
      'materials-scientist',
      'data-scientist',
      'technical-product-manager',
    ],
    companyIds: ['asml', 'intel', 'tsmc', 'arm'],
    subsectors: [
      'Chip design',
      'Wafer fabrication',
      'Process equipment',
      'Packaging',
      'Metrology',
    ],
    keyTechnologies: [
      'Extreme ultraviolet lithography',
      'Advanced packaging',
      'Wide-bandgap materials',
      'Process automation',
    ],
    careerFunctions: [
      'Process engineering',
      'Device design',
      'Equipment engineering',
      'Software',
      'Yield and quality',
    ],
    relatedInsightIds: ['semiconductor-engineering', 'industrial-placement'],
    tags: ['Semiconductors', 'Physics', 'Engineering'],
  },
  {
    id: 'technology',
    slug: 'technology',
    name: 'Technology',
    summary:
      'Building software, computing platforms and digital tools for people and organisations.',
    description:
      'Technology work ranges from software and data systems to research, infrastructure, product development and responsible deployment.',
    whyItMatters:
      'Digital systems increasingly shape how science, healthcare, industry and public services operate.',
    stemFields: ['Computer Science', 'Mathematics', 'Engineering', 'Physics'],
    careerIds: [
      'data-scientist',
      'technology-consultant',
      'technical-product-manager',
      'scientific-publishing',
    ],
    companyIds: ['microsoft', 'google', 'arm', 'ibm'],
    subsectors: [
      'Software products',
      'Cloud infrastructure',
      'Artificial intelligence',
      'Developer tools',
      'Scientific computing',
    ],
    keyTechnologies: [
      'Machine learning',
      'Distributed systems',
      'Edge computing',
      'Human-centred design',
    ],
    careerFunctions: [
      'Software engineering',
      'Data science',
      'Product management',
      'Research',
      'Technology operations',
    ],
    relatedInsightIds: ['data-across-sectors', 'technical-product'],
    tags: ['Technology', 'Computer Science', 'Data'],
  },
];

export const industriesV2: Industry[] = industrySeeds.map(
  ({ subsectors: _subsectors, keyTechnologies: _technologies, careerFunctions: _functions, ...industry }) => ({
    ...industry,
    ...industryDepth[industry.id],
  }),
);
