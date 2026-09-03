import type { Industry } from './types';

export type IndustryDepth = Pick<
  Industry,
  | 'subsectors'
  | 'keyTechnologies'
  | 'careerFunctions'
  | 'backgroundFits'
  | 'exampleProjects'
  | 'studentEntryPoints'
>;

export const industryDepth: Record<string, IndustryDepth> = {
  'advanced-materials': {
    subsectors: [
      { name: 'Functional materials', description: 'Materials designed for electrical, optical, magnetic or chemical behaviour, rather than strength alone.', exampleWork: ['Battery electrodes', 'Sensors', 'Electronic materials'], relevantCareerIds: ['materials-scientist', 'battery-scientist'] },
      { name: 'Composites and structures', description: 'Combining materials so a component is lighter, stronger or more durable than any single constituent.', exampleWork: ['Lightweight panels', 'Wind-turbine blades', 'Structural testing'], relevantCareerIds: ['materials-scientist', 'aerospace-engineer'] },
      { name: 'Coatings and surfaces', description: 'Controlling the outermost layer of a product to manage corrosion, friction, adhesion or biological response.', exampleWork: ['Protective coatings', 'Medical-device surfaces', 'Thin films'], relevantCareerIds: ['materials-scientist'] },
      { name: 'Characterisation and scale-up', description: 'Measuring structure and failure, then translating laboratory performance into repeatable manufacture.', exampleWork: ['Microscopy', 'Failure analysis', 'Pilot production'], relevantCareerIds: ['materials-scientist', 'semiconductor-process-engineer'] },
    ],
    keyTechnologies: [
      { name: 'High-throughput experimentation', description: 'Automated preparation and testing of many material compositions in parallel.', whyItMatters: 'It shortens the search for promising formulations while creating consistent comparison data.' },
      { name: 'Advanced microscopy', description: 'Imaging and spectroscopy methods that reveal structure from the component scale down to atoms.', whyItMatters: 'Performance failures often begin in features too small to see with ordinary inspection.' },
      { name: 'Computational materials discovery', description: 'Simulation and data-led methods used to predict useful compositions and properties.', whyItMatters: 'Models help teams focus expensive experiments on the most plausible candidates.' },
      { name: 'Circular materials', description: 'Designing products and processes around reuse, repair, recovery and lower-impact feedstocks.', whyItMatters: 'Material choices determine much of a product’s lifetime footprint and recoverability.' },
    ],
    careerFunctions: [
      { name: 'Materials R&D', description: 'Connect composition and processing choices to measurable performance.', exampleTasks: ['Design experiments', 'Interpret characterisation data', 'Compare formulations'], relevantFields: ['Materials Science', 'Chemistry', 'Physics'] },
      { name: 'Process engineering', description: 'Turn a successful laboratory method into a stable and safe production process.', exampleTasks: ['Define process windows', 'Investigate variation', 'Support scale-up'], relevantFields: ['Engineering', 'Chemistry', 'Materials Science'] },
      { name: 'Manufacturing and quality', description: 'Keep products within specification and investigate defects across production.', exampleTasks: ['Analyse failures', 'Improve controls', 'Validate changes'], relevantFields: ['Engineering', 'Materials Science', 'Physics'] },
      { name: 'Technical commercialisation', description: 'Translate material performance into a credible use case for customers and product teams.', exampleTasks: ['Evaluate applications', 'Run customer trials', 'Explain trade-offs'], relevantFields: ['Materials Science', 'Chemistry', 'Engineering'] },
    ],
    backgroundFits: [
      { field: 'Materials Science', directions: ['Structure–property relationships', 'Characterisation', 'Failure analysis', 'Scale-up'] },
      { field: 'Chemistry', directions: ['Formulation', 'Synthesis', 'Surface chemistry', 'Analytical science'] },
      { field: 'Physics', directions: ['Measurement', 'Electronic properties', 'Modelling', 'Instrumentation'] },
      { field: 'Engineering', directions: ['Process design', 'Manufacturing', 'Product integration', 'Reliability'] },
    ],
    exampleProjects: ['Improve the cycle life of a battery electrode.', 'Identify why a coating fails under humid conditions.', 'Reduce variation during composite manufacture.', 'Compare recycled feedstocks without losing performance.'],
    studentEntryPoints: ['Choose modules in characterisation, solid-state science or manufacturing.', 'Use a laboratory project to show careful experimental design and failure analysis.', 'Join design teams where material selection affects performance.', 'Look for placements in R&D, process development, testing or quality.'],
  },
  aerospace: {
    subsectors: [
      { name: 'Commercial aircraft', description: 'The structures, systems and integration work required to design and operate passenger and cargo aircraft safely.', exampleWork: ['Aerodynamics', 'Structures', 'Cabin systems'], relevantCareerIds: ['aerospace-engineer'] },
      { name: 'Civil propulsion', description: 'Engines and power systems that convert energy into reliable thrust under demanding thermal conditions.', exampleWork: ['Turbomachinery', 'Thermal analysis', 'Engine testing'], relevantCareerIds: ['aerospace-engineer', 'materials-scientist'] },
      { name: 'Space science systems', description: 'Satellites, instruments and platforms built for communications, observation and scientific missions.', exampleWork: ['Payloads', 'Orbital systems', 'Ground software'], relevantCareerIds: ['aerospace-engineer', 'data-scientist'] },
      { name: 'Manufacture and maintenance', description: 'Producing, inspecting and sustaining aircraft throughout long service lives.', exampleWork: ['Precision manufacture', 'Non-destructive testing', 'Maintenance planning'], relevantCareerIds: ['aerospace-engineer', 'materials-scientist'] },
    ],
    keyTechnologies: [
      { name: 'Lower-carbon propulsion', description: 'New engine architectures, fuels and electric systems intended to reduce aviation emissions.', whyItMatters: 'Propulsion choices shape efficiency, aircraft design and infrastructure.' },
      { name: 'Digital twins', description: 'Virtual representations updated with test or operational data to study system behaviour.', whyItMatters: 'They support design decisions, maintenance planning and fault investigation.' },
      { name: 'Lightweight composites', description: 'Fibre-reinforced materials that deliver high strength at lower mass.', whyItMatters: 'Lower weight can reduce energy use, but demands careful manufacture and inspection.' },
      { name: 'Autonomous inspection', description: 'Robotics, sensing and computer vision used to inspect structures and components.', whyItMatters: 'Repeatable inspection helps teams find defects earlier and maintain complex fleets.' },
    ],
    careerFunctions: [
      { name: 'Design engineering', description: 'Develop components and systems against performance, weight, cost and safety constraints.', exampleTasks: ['Create concepts', 'Run analysis', 'Review test evidence'], relevantFields: ['Engineering', 'Physics', 'Materials Science'] },
      { name: 'Systems and safety', description: 'Manage requirements and interactions so the complete aircraft or spacecraft behaves safely.', exampleTasks: ['Trace requirements', 'Assess hazards', 'Coordinate verification'], relevantFields: ['Engineering', 'Physics', 'Computer Science'] },
      { name: 'Test and certification', description: 'Plan evidence that a design meets technical and regulatory requirements.', exampleTasks: ['Design test plans', 'Analyse results', 'Document compliance'], relevantFields: ['Engineering', 'Physics', 'Materials Science'] },
      { name: 'Data and software', description: 'Build control, simulation and operational tools for complex flight systems.', exampleTasks: ['Develop simulations', 'Analyse sensor data', 'Improve diagnostic tools'], relevantFields: ['Computer Science', 'Mathematics', 'Engineering'] },
    ],
    backgroundFits: [
      { field: 'Engineering', directions: ['Structures', 'Propulsion', 'Systems', 'Manufacturing'] },
      { field: 'Physics', directions: ['Aerodynamics', 'Instrumentation', 'Modelling', 'Space systems'] },
      { field: 'Materials Science', directions: ['Composites', 'High-temperature materials', 'Failure analysis', 'Coatings'] },
      { field: 'Computer Science', directions: ['Simulation', 'Embedded software', 'Autonomy', 'Operational data'] },
    ],
    exampleProjects: ['Model thermal stresses in a propulsion component.', 'Plan verification for a flight-control change.', 'Investigate an unexpected pattern in engine sensor data.', 'Reduce manufacturing defects in a composite panel.'],
    studentEntryPoints: ['Build evidence through design teams, robotics or flight projects.', 'Practise requirements, testing and structured technical documentation.', 'Use simulation or data projects to show how you validate a model.', 'Seek civil aerospace placements across design, systems, manufacture or maintenance.'],
  },
  biotechnology: {
    subsectors: [
      { name: 'Therapeutics', description: 'Using cells, proteins, genes or other biological mechanisms to develop potential treatments.', exampleWork: ['Target validation', 'Assay development', 'Preclinical studies'], relevantCareerIds: ['biotech-researcher', 'pharmaceutical-r-and-d-scientist'] },
      { name: 'Genomics and bioinformatics', description: 'Generating and interpreting biological sequence data to understand variation and disease.', exampleWork: ['Sequencing analysis', 'Variant interpretation', 'Pipeline development'], relevantCareerIds: ['biotech-researcher', 'data-scientist'] },
      { name: 'Diagnostics and research tools', description: 'Creating tests, instruments and reagents that make biological questions measurable.', exampleWork: ['Diagnostic assays', 'Laboratory instruments', 'Reagent development'], relevantCareerIds: ['biotech-researcher', 'technical-product-manager'] },
      { name: 'Bioprocessing', description: 'Growing biological systems and purifying products consistently at manufacturing scale.', exampleWork: ['Cell culture', 'Process development', 'Purification'], relevantCareerIds: ['biotech-researcher'] },
    ],
    keyTechnologies: [
      { name: 'Gene editing', description: 'Tools that make targeted changes to genetic material for research or therapeutic development.', whyItMatters: 'They allow precise tests of biological function and new treatment strategies.' },
      { name: 'Single-cell analysis', description: 'Methods that measure individual cells instead of averaging across a sample.', whyItMatters: 'Cell-to-cell differences can reveal rare populations and disease mechanisms.' },
      { name: 'Machine learning for biology', description: 'Computational methods used to find patterns in sequence, imaging and experimental data.', whyItMatters: 'They can prioritise experiments, but depend on rigorous biological context and validation.' },
      { name: 'Continuous bioprocessing', description: 'Manufacturing approaches that connect production steps into a more continuous flow.', whyItMatters: 'Better control can improve consistency, throughput and use of equipment.' },
    ],
    careerFunctions: [
      { name: 'Discovery research', description: 'Design experiments that test biological mechanisms and possible intervention points.', exampleTasks: ['Develop assays', 'Analyse results', 'Refine hypotheses'], relevantFields: ['Biology', 'Medicine', 'Chemistry'] },
      { name: 'Bioinformatics and data', description: 'Turn large biological datasets into reproducible evidence.', exampleTasks: ['Build analysis pipelines', 'Check data quality', 'Interpret patterns with scientists'], relevantFields: ['Computer Science', 'Mathematics', 'Biology'] },
      { name: 'Bioprocess engineering', description: 'Develop robust ways to produce biological products safely and consistently.', exampleTasks: ['Optimise culture conditions', 'Scale processes', 'Monitor critical parameters'], relevantFields: ['Engineering', 'Biology', 'Chemistry'] },
      { name: 'Clinical and regulatory development', description: 'Plan evidence and documentation needed to evaluate products in people.', exampleTasks: ['Review study evidence', 'Coordinate submissions', 'Track safety information'], relevantFields: ['Medicine', 'Biology', 'Chemistry'] },
    ],
    backgroundFits: [
      { field: 'Biology', directions: ['Assays', 'Cell systems', 'Genomics', 'Discovery research'] },
      { field: 'Medicine', directions: ['Clinical evidence', 'Translational science', 'Safety', 'Diagnostics'] },
      { field: 'Chemistry', directions: ['Molecular design', 'Analytics', 'Formulation', 'Purification'] },
      { field: 'Computer Science', directions: ['Bioinformatics', 'Imaging', 'Data platforms', 'Laboratory automation'] },
      { field: 'Engineering', directions: ['Bioprocessing', 'Instrumentation', 'Scale-up', 'Manufacturing systems'] },
    ],
    exampleProjects: ['Develop an assay that distinguishes a useful biological response.', 'Build a reproducible pipeline for sequencing data.', 'Scale a cell-culture process while maintaining product quality.', 'Validate a diagnostic result across different sample conditions.'],
    studentEntryPoints: ['Use research projects to demonstrate careful controls and reproducible analysis.', 'Learn enough statistics or coding to work confidently with biological data.', 'Explore student synthetic-biology teams or laboratory societies.', 'Look for research, diagnostics, bioprocess or data placements.'],
  },
  chemicals: {
    subsectors: [
      { name: 'Specialty chemicals', description: 'High-value ingredients designed to deliver a specific function in products and industrial processes.', exampleWork: ['Additives', 'Electronic chemicals', 'Performance ingredients'], relevantCareerIds: ['materials-scientist'] },
      { name: 'Process technology', description: 'The equipment and operating methods used to convert feedstocks safely and consistently.', exampleWork: ['Reaction engineering', 'Separations', 'Process control'], relevantCareerIds: ['materials-scientist'] },
      { name: 'Catalysis', description: 'Developing materials and conditions that make reactions faster, cleaner or more selective.', exampleWork: ['Catalyst synthesis', 'Reactor trials', 'Surface analysis'], relevantCareerIds: ['materials-scientist', 'battery-scientist'] },
      { name: 'Formulation', description: 'Combining ingredients to achieve stable performance in a finished product.', exampleWork: ['Coatings', 'Consumer formulations', 'Industrial fluids'], relevantCareerIds: ['materials-scientist', 'medicinal-chemist'] },
    ],
    keyTechnologies: [
      { name: 'Process intensification', description: 'Redesigning equipment or combining process steps to use less space, energy and material.', whyItMatters: 'Smaller, more efficient processes can improve safety and reduce operating impact.' },
      { name: 'Electrified production', description: 'Replacing fossil-fired heat or mechanical steps with electrically powered alternatives.', whyItMatters: 'Electrification can reduce emissions where low-carbon power is available.' },
      { name: 'Green chemistry', description: 'Design principles that reduce hazardous substances, waste and energy across a chemical route.', whyItMatters: 'Environmental performance is often determined before a process reaches scale.' },
      { name: 'Advanced catalysis', description: 'New catalyst structures and characterisation methods that improve reaction selectivity.', whyItMatters: 'Selectivity reduces waste and can make previously impractical routes viable.' },
    ],
    careerFunctions: [
      { name: 'Chemical R&D', description: 'Develop molecules, formulations and reaction routes against a defined performance need.', exampleTasks: ['Plan syntheses', 'Test properties', 'Compare routes'], relevantFields: ['Chemistry', 'Materials Science'] },
      { name: 'Process engineering', description: 'Design and improve how chemicals are produced safely, consistently and at scale.', exampleTasks: ['Model processes', 'Run plant trials', 'Investigate constraints'], relevantFields: ['Engineering', 'Chemistry'] },
      { name: 'Operations and safety', description: 'Keep complex production assets stable while managing risk and continuous improvement.', exampleTasks: ['Monitor performance', 'Review hazards', 'Coordinate changes'], relevantFields: ['Engineering', 'Chemistry', 'Environmental / Earth Science'] },
      { name: 'Quality and product support', description: 'Connect analytical evidence, specifications and customer performance.', exampleTasks: ['Investigate deviations', 'Validate methods', 'Support applications'], relevantFields: ['Chemistry', 'Materials Science', 'Engineering'] },
    ],
    backgroundFits: [
      { field: 'Chemistry', directions: ['Synthesis', 'Formulation', 'Catalysis', 'Analytical science'] },
      { field: 'Engineering', directions: ['Process design', 'Scale-up', 'Operations', 'Safety'] },
      { field: 'Materials Science', directions: ['Performance testing', 'Coatings', 'Interfaces', 'Product development'] },
      { field: 'Environmental / Earth Science', directions: ['Emissions', 'Water systems', 'Environmental monitoring', 'Remediation'] },
    ],
    exampleProjects: ['Increase reaction selectivity while reducing solvent use.', 'Diagnose variation in a continuous production process.', 'Reformulate a coating to meet a new performance constraint.', 'Evaluate an electrified heat source for an industrial step.'],
    studentEntryPoints: ['Build strong foundations in thermodynamics, kinetics, transport or analytical methods.', 'Use laboratory work to show safe practice and thoughtful interpretation.', 'Explore design projects that connect chemistry to scale and economics.', 'Seek placements in R&D, process engineering, operations or quality.'],
  },
  'climate-sustainability': {
    subsectors: [
      { name: 'Climate technology', description: 'Physical and digital systems designed to reduce emissions or resource use.', exampleWork: ['Carbon capture', 'Low-carbon materials', 'Efficiency systems'], relevantCareerIds: ['sustainability-consultant', 'battery-scientist'] },
      { name: 'Renewable systems', description: 'Generating and integrating energy from wind, solar and other replenishing resources.', exampleWork: ['Resource assessment', 'System design', 'Performance monitoring'], relevantCareerIds: ['energy-analyst'] },
      { name: 'Environmental intelligence', description: 'Measuring environmental change and translating evidence into decisions.', exampleWork: ['Remote sensing', 'Life-cycle assessment', 'Impact analysis'], relevantCareerIds: ['data-scientist', 'sustainability-consultant'] },
      { name: 'Adaptation and resilience', description: 'Preparing infrastructure, services and communities for physical climate risks.', exampleWork: ['Flood modelling', 'Heat resilience', 'Infrastructure planning'], relevantCareerIds: ['sustainability-consultant', 'data-scientist'] },
    ],
    keyTechnologies: [
      { name: 'Carbon capture', description: 'Processes that separate carbon dioxide from industrial streams or the atmosphere.', whyItMatters: 'Some hard-to-abate activities may need capture alongside deep emissions reductions.' },
      { name: 'Remote sensing', description: 'Satellite, airborne and ground sensors used to observe environmental conditions over time.', whyItMatters: 'Consistent measurement helps reveal change across large or inaccessible areas.' },
      { name: 'Life-cycle assessment', description: 'A method for comparing environmental impacts across a product’s full life.', whyItMatters: 'It helps teams avoid shifting a burden from one stage or impact to another.' },
      { name: 'Grid flexibility', description: 'Storage, demand response and control systems that balance variable generation.', whyItMatters: 'Flexible systems make it easier to operate electricity networks with more renewables.' },
    ],
    careerFunctions: [
      { name: 'Climate engineering', description: 'Develop and deploy equipment, infrastructure and processes with lower environmental impact.', exampleTasks: ['Model systems', 'Evaluate designs', 'Support delivery'], relevantFields: ['Engineering', 'Physics', 'Chemistry'] },
      { name: 'Environmental analysis', description: 'Measure impacts, uncertainty and change to inform practical choices.', exampleTasks: ['Analyse monitoring data', 'Assess impacts', 'Communicate evidence'], relevantFields: ['Environmental / Earth Science', 'Mathematics', 'Chemistry'] },
      { name: 'Data and modelling', description: 'Build models that connect climate, energy or operational data to decisions.', exampleTasks: ['Prepare datasets', 'Test scenarios', 'Explain uncertainty'], relevantFields: ['Mathematics', 'Computer Science', 'Physics'] },
      { name: 'Policy and implementation', description: 'Turn evidence into standards, programmes and changes that can be delivered.', exampleTasks: ['Compare interventions', 'Consult stakeholders', 'Track outcomes'], relevantFields: ['Environmental / Earth Science', 'Engineering', 'Mathematics'] },
    ],
    backgroundFits: [
      { field: 'Environmental / Earth Science', directions: ['Measurement', 'Climate risk', 'Impact assessment', 'Policy evidence'] },
      { field: 'Engineering', directions: ['Energy systems', 'Infrastructure', 'Process improvement', 'Technology deployment'] },
      { field: 'Chemistry', directions: ['Carbon capture', 'Low-impact processes', 'Materials', 'Environmental analysis'] },
      { field: 'Physics', directions: ['Energy modelling', 'Sensing', 'Atmospheric measurement', 'System performance'] },
      { field: 'Mathematics', directions: ['Scenario analysis', 'Optimisation', 'Risk modelling', 'Environmental data'] },
    ],
    exampleProjects: ['Compare decarbonisation options for an industrial process.', 'Map heat exposure using environmental and demographic data.', 'Model how storage changes renewable-grid performance.', 'Assess the full life-cycle impact of a new material.'],
    studentEntryPoints: ['Combine technical depth with an understanding of systems and measurable outcomes.', 'Use public environmental datasets for a transparent analysis project.', 'Join energy, sustainability or engineering design challenges.', 'Seek experience in monitoring, technology delivery, operations or policy research.'],
  },
  consulting: {
    subsectors: [
      { name: 'Technology consulting', description: 'Helping organisations select, design and deliver complex digital systems.', exampleWork: ['Architecture choices', 'Platform delivery', 'Technology roadmaps'], relevantCareerIds: ['technology-consultant'] },
      { name: 'Operations', description: 'Improving how services, laboratories, factories and supply networks perform.', exampleWork: ['Process redesign', 'Capacity analysis', 'Quality improvement'], relevantCareerIds: ['strategy-consultant', 'technology-consultant'] },
      { name: 'Science and healthcare advisory', description: 'Applying domain evidence to product, clinical and organisational questions.', exampleWork: ['Evidence reviews', 'Service design', 'R&D strategy'], relevantCareerIds: ['strategy-consultant', 'sustainability-consultant'] },
      { name: 'Sustainability and public systems', description: 'Supporting practical decisions in climate, infrastructure and public services.', exampleWork: ['Transition plans', 'Programme design', 'Impact assessment'], relevantCareerIds: ['sustainability-consultant'] },
    ],
    keyTechnologies: [
      { name: 'Decision-support systems', description: 'Tools that organise evidence, scenarios and trade-offs for a specific decision.', whyItMatters: 'They make assumptions visible and help teams compare options consistently.' },
      { name: 'Advanced analytics', description: 'Statistical and optimisation methods applied to operational or strategic questions.', whyItMatters: 'Good analysis can reveal drivers and constraints that intuition misses.' },
      { name: 'Cloud platforms', description: 'Shared computing infrastructure used to modernise data and software services.', whyItMatters: 'Platform choices affect scalability, security and how quickly teams can improve services.' },
      { name: 'Digital twins', description: 'Models of physical or operational systems used to test scenarios before changing reality.', whyItMatters: 'They connect engineering evidence with planning and operational decisions.' },
    ],
    careerFunctions: [
      { name: 'Problem structuring', description: 'Turn an ambiguous question into testable parts, decisions and evidence needs.', exampleTasks: ['Frame questions', 'Build hypotheses', 'Plan analysis'], relevantFields: ['Mathematics', 'Engineering', 'Physics'] },
      { name: 'Technology delivery', description: 'Coordinate the design and adoption of systems that work for users and operations.', exampleTasks: ['Map requirements', 'Align teams', 'Test solutions'], relevantFields: ['Computer Science', 'Engineering', 'Mathematics'] },
      { name: 'Scientific advisory', description: 'Bring specialist evidence into decisions about products, research and services.', exampleTasks: ['Review literature', 'Interview experts', 'Explain implications'], relevantFields: ['Biology', 'Chemistry', 'Medicine', 'Physics'] },
      { name: 'Change and implementation', description: 'Help an organisation move from a recommendation to a workable new practice.', exampleTasks: ['Design pilots', 'Track adoption', 'Resolve delivery barriers'], relevantFields: ['Engineering', 'Computer Science', 'Mathematics'] },
    ],
    backgroundFits: [
      { field: 'Engineering', directions: ['Operations', 'Systems change', 'Technical strategy', 'Delivery'] },
      { field: 'Computer Science', directions: ['Digital transformation', 'Architecture', 'Data strategy', 'Technology delivery'] },
      { field: 'Mathematics', directions: ['Analytics', 'Optimisation', 'Decision modelling', 'Problem structuring'] },
      { field: 'Biology', directions: ['Healthcare advisory', 'R&D questions', 'Scientific evidence', 'Service improvement'] },
      { field: 'Chemistry', directions: ['Industrial operations', 'Science-led strategy', 'Sustainability', 'Industrial technology assessment'] },
    ],
    exampleProjects: ['Redesign how a laboratory prioritises and tracks samples.', 'Compare technology options for a manufacturing operation.', 'Build a service-capacity model for a healthcare provider.', 'Design a pilot for reducing resource use across sites.'],
    studentEntryPoints: ['Practise turning open questions into clear issue trees and evidence plans.', 'Use case competitions selectively to build structured communication.', 'Lead a project where you must align people with different expertise.', 'Look for internships in technology, operations, healthcare or sustainability consulting.'],
  },
  energy: {
    subsectors: [
      { name: 'Power generation', description: 'Converting wind, sunlight, heat and other energy sources into useful electricity.', exampleWork: ['Plant performance', 'Renewable design', 'Asset engineering'], relevantCareerIds: ['energy-analyst', 'aerospace-engineer'] },
      { name: 'Networks and grids', description: 'Moving electricity safely while balancing supply, demand and system stability.', exampleWork: ['Grid planning', 'Protection systems', 'Control rooms'], relevantCareerIds: ['energy-analyst', 'data-scientist'] },
      { name: 'Energy storage', description: 'Storing electrical or thermal energy so it can be used when and where it is needed.', exampleWork: ['Battery systems', 'Thermal storage', 'System integration'], relevantCareerIds: ['battery-scientist', 'materials-scientist'] },
      { name: 'Industrial energy and projects', description: 'Improving energy use in industry and delivering new infrastructure from design through operation.', exampleWork: ['Process heat', 'Project engineering', 'Efficiency programmes'], relevantCareerIds: ['energy-analyst', 'sustainability-consultant'] },
    ],
    keyTechnologies: [
      { name: 'Long-duration storage', description: 'Storage systems designed to supply energy for many hours or longer.', whyItMatters: 'They can help balance periods of low renewable generation.' },
      { name: 'Grid modelling', description: 'Simulation of power flows, constraints and future demand across electricity networks.', whyItMatters: 'Networks must be planned before new generation and demand can connect reliably.' },
      { name: 'Hydrogen systems', description: 'Producing, storing and using hydrogen as a chemical feedstock or energy carrier.', whyItMatters: 'Hydrogen may help decarbonise selected industrial processes where direct electrification is difficult.' },
      { name: 'Advanced power electronics', description: 'Electronic systems that convert and control electrical power efficiently.', whyItMatters: 'They are central to renewables, storage, electric transport and modern grids.' },
    ],
    careerFunctions: [
      { name: 'Energy engineering', description: 'Design and integrate equipment that generates, converts, stores or uses energy.', exampleTasks: ['Specify systems', 'Model performance', 'Review designs'], relevantFields: ['Engineering', 'Physics', 'Chemistry'] },
      { name: 'Operations', description: 'Keep assets safe, reliable and efficient under changing conditions.', exampleTasks: ['Monitor performance', 'Plan maintenance', 'Investigate faults'], relevantFields: ['Engineering', 'Physics', 'Computer Science'] },
      { name: 'Energy-systems analysis', description: 'Compare scenarios across technology, demand, infrastructure and policy.', exampleTasks: ['Build models', 'Test assumptions', 'Explain trade-offs'], relevantFields: ['Mathematics', 'Physics', 'Engineering'] },
      { name: 'Project development', description: 'Move an energy project from early concept through engineering, approvals and delivery.', exampleTasks: ['Evaluate sites', 'Coordinate studies', 'Manage technical risk'], relevantFields: ['Engineering', 'Environmental / Earth Science', 'Physics'] },
    ],
    backgroundFits: [
      { field: 'Engineering', directions: ['Generation', 'Networks', 'Storage', 'Project delivery'] },
      { field: 'Physics', directions: ['System modelling', 'Power electronics', 'Performance analysis', 'Instrumentation'] },
      { field: 'Chemistry', directions: ['Batteries', 'Hydrogen', 'Process energy', 'Materials'] },
      { field: 'Environmental / Earth Science', directions: ['Site assessment', 'Impacts', 'Resource data', 'Permitting evidence'] },
      { field: 'Mathematics', directions: ['Forecasting', 'Optimisation', 'Grid scenarios', 'Reliability analysis'] },
    ],
    exampleProjects: ['Model how new demand affects a regional electricity network.', 'Improve the operating efficiency of a generation asset.', 'Compare storage technologies for a defined duty cycle.', 'Plan the technical studies needed for a renewable project.'],
    studentEntryPoints: ['Take modules in thermodynamics, power systems, electrochemistry or environmental assessment.', 'Use open energy data to test a clear systems question.', 'Join energy or engineering societies and design projects.', 'Seek placements across engineering, analysis, operations or project development.'],
  },
  'healthcare-medtech': {
    subsectors: [
      { name: 'Medical devices', description: 'Physical products used to diagnose, monitor or treat patients safely.', exampleWork: ['Implants', 'Monitoring systems', 'Surgical tools'], relevantCareerIds: ['technical-product-manager', 'pharmaceutical-r-and-d-scientist'] },
      { name: 'Diagnostics', description: 'Tests and instruments that turn biological signals into useful clinical information.', exampleWork: ['Assays', 'Point-of-care tests', 'Laboratory platforms'], relevantCareerIds: ['biotech-researcher', 'data-scientist'] },
      { name: 'Imaging', description: 'Systems that create and interpret images of anatomy, physiology or treatment.', exampleWork: ['MRI', 'Ultrasound', 'Image reconstruction'], relevantCareerIds: ['data-scientist'] },
      { name: 'Digital health and clinical engineering', description: 'Software, connected devices and hospital engineering that support care delivery.', exampleWork: ['Clinical software', 'Device integration', 'Equipment safety'], relevantCareerIds: ['technical-product-manager', 'technology-consultant'] },
    ],
    keyTechnologies: [
      { name: 'Biosensors', description: 'Devices that convert a biological interaction into a measurable signal.', whyItMatters: 'They enable faster monitoring and diagnostics closer to the patient.' },
      { name: 'Medical robotics', description: 'Robotic systems that assist procedures, rehabilitation or laboratory workflows.', whyItMatters: 'They can improve precision and consistency when designed around clinical practice.' },
      { name: 'Advanced imaging', description: 'Hardware and computational methods that improve how the body is visualised.', whyItMatters: 'Better images can support earlier diagnosis and more precise treatment planning.' },
      { name: 'Responsible clinical AI', description: 'Machine-learning tools evaluated for safety, bias and usefulness in clinical settings.', whyItMatters: 'Clinical performance depends on representative data, workflow fit and continued monitoring.' },
    ],
    careerFunctions: [
      { name: 'Product development', description: 'Turn a clinical need into a device or software product that can be tested and manufactured.', exampleTasks: ['Define requirements', 'Prototype systems', 'Coordinate verification'], relevantFields: ['Engineering', 'Computer Science', 'Medicine'] },
      { name: 'Clinical science', description: 'Connect product development with clinical evidence and real patterns of care.', exampleTasks: ['Review evidence', 'Support studies', 'Interpret clinical needs'], relevantFields: ['Medicine', 'Biology', 'Physics'] },
      { name: 'Quality and regulation', description: 'Build evidence and controls that support safe, consistent products.', exampleTasks: ['Manage risk files', 'Review validation', 'Investigate issues'], relevantFields: ['Engineering', 'Biology', 'Medicine'] },
      { name: 'Data and software', description: 'Develop secure analytical and digital systems for clinical use.', exampleTasks: ['Build pipelines', 'Validate algorithms', 'Design clinician workflows'], relevantFields: ['Computer Science', 'Mathematics', 'Physics'] },
    ],
    backgroundFits: [
      { field: 'Medicine', directions: ['Clinical needs', 'Evidence', 'Safety', 'Product use'] },
      { field: 'Biology', directions: ['Diagnostics', 'Biosensors', 'Clinical science', 'Assay development'] },
      { field: 'Engineering', directions: ['Device design', 'Systems integration', 'Verification', 'Manufacturing'] },
      { field: 'Physics', directions: ['Imaging', 'Instrumentation', 'Signal processing', 'Measurement'] },
      { field: 'Computer Science', directions: ['Clinical software', 'Data platforms', 'Algorithms', 'Cybersecurity'] },
    ],
    exampleProjects: ['Validate a sensor across realistic patient-use conditions.', 'Improve the image quality and speed of a reconstruction algorithm.', 'Redesign a device interface after observing a clinical workflow.', 'Investigate the cause of variation in a diagnostic test.'],
    studentEntryPoints: ['Learn how clinical need, risk and evidence shape product decisions.', 'Use design projects to show testing with real users and constraints.', 'Explore biomedical engineering, coding or healthcare innovation societies.', 'Seek placements in product development, clinical science, quality or data.'],
  },
  pharmaceuticals: {
    subsectors: [
      { name: 'Discovery research', description: 'Finding and testing biological targets, molecules and mechanisms that could become medicines.', exampleWork: ['Target validation', 'Screening', 'Molecule design'], relevantCareerIds: ['medicinal-chemist', 'pharmaceutical-r-and-d-scientist'] },
      { name: 'Translational and clinical science', description: 'Connecting laboratory evidence with studies that examine effects in people.', exampleWork: ['Biomarkers', 'Trial design', 'Clinical data'], relevantCareerIds: ['pharmaceutical-r-and-d-scientist', 'biotech-researcher'] },
      { name: 'Development and manufacturing', description: 'Designing formulations and processes that produce reliable medicines at scale.', exampleWork: ['Formulation', 'Process development', 'Technology transfer'], relevantCareerIds: ['materials-scientist', 'medicinal-chemist'] },
      { name: 'Quality and regulatory science', description: 'Maintaining evidence, controls and submissions throughout a medicine’s life cycle.', exampleWork: ['Analytical validation', 'Quality systems', 'Regulatory submissions'], relevantCareerIds: ['patent-attorney', 'pharmaceutical-r-and-d-scientist'] },
    ],
    keyTechnologies: [
      { name: 'Structure-based design', description: 'Using molecular structures and computation to guide the design of candidate medicines.', whyItMatters: 'It helps chemists focus changes on interactions most likely to improve a candidate.' },
      { name: 'Biomarkers', description: 'Measurable biological signals used to understand disease or response to treatment.', whyItMatters: 'They can connect mechanism, patient selection and clinical evidence.' },
      { name: 'Continuous manufacturing', description: 'Linked production steps operated as a controlled flow rather than isolated batches.', whyItMatters: 'It can improve consistency and responsiveness when thoroughly validated.' },
      { name: 'Clinical data platforms', description: 'Systems that bring together study data, monitoring and analysis across trials.', whyItMatters: 'Reliable data handling is essential for interpretable evidence and participant safety.' },
    ],
    careerFunctions: [
      { name: 'Research and discovery', description: 'Build evidence around disease mechanisms and candidate interventions.', exampleTasks: ['Design experiments', 'Interpret assay data', 'Choose next studies'], relevantFields: ['Biology', 'Chemistry', 'Medicine'] },
      { name: 'Clinical development', description: 'Plan and analyse studies that evaluate safety and potential benefit in people.', exampleTasks: ['Develop protocols', 'Review clinical data', 'Coordinate evidence'], relevantFields: ['Medicine', 'Biology', 'Mathematics'] },
      { name: 'Process and manufacturing', description: 'Develop stable methods to formulate, make and test medicines at scale.', exampleTasks: ['Optimise processes', 'Transfer methods', 'Investigate deviations'], relevantFields: ['Engineering', 'Chemistry', 'Materials Science'] },
      { name: 'Quality and regulation', description: 'Maintain the scientific record and controls required for reliable medicines.', exampleTasks: ['Review validation', 'Prepare submissions', 'Manage changes'], relevantFields: ['Chemistry', 'Biology', 'Medicine'] },
    ],
    backgroundFits: [
      { field: 'Biology', directions: ['Disease mechanisms', 'Assays', 'Translational science', 'Clinical evidence'] },
      { field: 'Chemistry', directions: ['Molecule design', 'Analytics', 'Formulation', 'Process chemistry'] },
      { field: 'Medicine', directions: ['Clinical development', 'Safety', 'Medical evidence', 'Patient pathways'] },
      { field: 'Engineering', directions: ['Manufacturing', 'Scale-up', 'Automation', 'Process control'] },
      { field: 'Computer Science', directions: ['Discovery data', 'Clinical platforms', 'Modelling', 'Research software'] },
    ],
    exampleProjects: ['Optimise a molecule while balancing potency and physical properties.', 'Develop a biomarker plan for an early clinical study.', 'Transfer a laboratory process into a controlled production setting.', 'Investigate an unexpected analytical result before batch release.'],
    studentEntryPoints: ['Use laboratory or computational projects to demonstrate reproducible evidence.', 'Learn how discovery, clinical work, manufacturing and regulation connect.', 'Practise communicating uncertainty and experimental decisions clearly.', 'Look for placements in research, development, manufacturing, quality or data.'],
  },
  semiconductors: {
    subsectors: [
      { name: 'Chip design', description: 'Defining circuits and architectures that deliver computing, sensing or communications functions.', exampleWork: ['Processor design', 'Verification', 'Low-power circuits'], relevantCareerIds: ['semiconductor-process-engineer', 'technical-product-manager'] },
      { name: 'Wafer fabrication', description: 'Building devices layer by layer through tightly controlled deposition, patterning, etching and implantation.', exampleWork: ['Lithography', 'Thin films', 'Process integration'], relevantCareerIds: ['semiconductor-process-engineer', 'materials-scientist'] },
      { name: 'Equipment and metrology', description: 'Creating machines and measurement systems capable of nanometre-scale control.', exampleWork: ['Process tools', 'Optical systems', 'Defect inspection'], relevantCareerIds: ['semiconductor-process-engineer', 'aerospace-engineer'] },
      { name: 'Packaging and test', description: 'Connecting, protecting and evaluating chips so they can work reliably inside products.', exampleWork: ['Advanced packaging', 'Thermal management', 'Reliability testing'], relevantCareerIds: ['materials-scientist', 'data-scientist'] },
    ],
    keyTechnologies: [
      { name: 'Extreme ultraviolet lithography', description: 'Very-short-wavelength imaging used to pattern the smallest features on advanced chips.', whyItMatters: 'It enables denser devices but requires exceptional optics, vacuum and process control.' },
      { name: 'Advanced packaging', description: 'Techniques that connect multiple chips and specialised components in one system.', whyItMatters: 'System performance increasingly depends on how devices are combined, cooled and connected.' },
      { name: 'Wide-bandgap materials', description: 'Semiconductors such as silicon carbide and gallium nitride used in high-power applications.', whyItMatters: 'They can switch power more efficiently in vehicles, grids and industrial equipment.' },
      { name: 'Process automation', description: 'Sensors, control software and analytics that keep thousands of fabrication steps within tight limits.', whyItMatters: 'Small deviations can affect yield, reliability and the economics of an entire production line.' },
    ],
    careerFunctions: [
      { name: 'Process engineering', description: 'Develop and control fabrication steps so devices meet performance and yield targets.', exampleTasks: ['Design experiments', 'Analyse variation', 'Set process windows'], relevantFields: ['Engineering', 'Materials Science', 'Chemistry'] },
      { name: 'Device and circuit design', description: 'Translate a product need into device structures, circuits and verified behaviour.', exampleTasks: ['Model performance', 'Design circuits', 'Run verification'], relevantFields: ['Engineering', 'Physics', 'Computer Science'] },
      { name: 'Equipment engineering', description: 'Build and sustain the precision tools used in fabrication and measurement.', exampleTasks: ['Diagnose equipment', 'Improve subsystems', 'Plan tests'], relevantFields: ['Engineering', 'Physics', 'Computer Science'] },
      { name: 'Yield and quality', description: 'Find patterns across test and process data to reduce defects and improve reliability.', exampleTasks: ['Analyse wafer maps', 'Lead root-cause work', 'Validate improvements'], relevantFields: ['Mathematics', 'Computer Science', 'Engineering'] },
    ],
    backgroundFits: [
      { field: 'Physics', directions: ['Device behaviour', 'Optics', 'Measurement', 'Modelling'] },
      { field: 'Engineering', directions: ['Process integration', 'Equipment', 'Circuits', 'Control'] },
      { field: 'Materials Science', directions: ['Thin films', 'Interfaces', 'Reliability', 'Packaging'] },
      { field: 'Computer Science', directions: ['Design automation', 'Process software', 'Data systems', 'Verification'] },
      { field: 'Chemistry', directions: ['Deposition', 'Etching', 'Surface chemistry', 'Contamination control'] },
    ],
    exampleProjects: ['Improve lithography yield by isolating a source of process variation.', 'Model how a device behaves across temperature and voltage.', 'Reduce contamination introduced during a wafer-handling step.', 'Develop a diagnostic tool for a precision manufacturing system.'],
    studentEntryPoints: ['Take modules in solid-state physics, electronics, materials or control.', 'Use cleanroom, fabrication or characterisation projects when available.', 'Show disciplined experimentation and statistical root-cause analysis.', 'Look for placements across design, process, equipment, software or test.'],
  },
  technology: {
    subsectors: [
      { name: 'Software products', description: 'Applications and services designed around a recurring user need.', exampleWork: ['Product engineering', 'User platforms', 'Developer tools'], relevantCareerIds: ['technical-product-manager', 'data-scientist'] },
      { name: 'Cloud and infrastructure', description: 'The computing, storage and networking layers that keep digital services reliable.', exampleWork: ['Distributed systems', 'Reliability', 'Platform engineering'], relevantCareerIds: ['technology-consultant', 'data-scientist'] },
      { name: 'Data and artificial intelligence', description: 'Systems that organise data, build models and support human or automated decisions.', exampleWork: ['Data platforms', 'Machine learning', 'Model evaluation'], relevantCareerIds: ['data-scientist', 'technical-product-manager'] },
      { name: 'Scientific computing', description: 'Software and infrastructure built for simulation, experiments and research workflows.', exampleWork: ['Research software', 'Modelling tools', 'Laboratory platforms'], relevantCareerIds: ['data-scientist', 'scientific-publishing'] },
    ],
    keyTechnologies: [
      { name: 'Machine learning', description: 'Methods that learn patterns from data for prediction, classification or generation.', whyItMatters: 'Useful systems require suitable data, evaluation and careful integration into real decisions.' },
      { name: 'Distributed systems', description: 'Software designed to work across many connected computers and tolerate failure.', whyItMatters: 'Modern services depend on scale, reliability and clear control of complex dependencies.' },
      { name: 'Edge computing', description: 'Processing data close to devices instead of sending everything to a central service.', whyItMatters: 'It can reduce delay, bandwidth use and dependence on continuous connectivity.' },
      { name: 'Human-centred design', description: 'Developing technology around observed user needs, constraints and behaviour.', whyItMatters: 'Technically impressive systems fail when people cannot understand or use them well.' },
    ],
    careerFunctions: [
      { name: 'Software engineering', description: 'Design, build and maintain dependable digital products and platforms.', exampleTasks: ['Develop features', 'Review code', 'Improve reliability'], relevantFields: ['Computer Science', 'Engineering', 'Mathematics'] },
      { name: 'Data science', description: 'Use statistical and computational methods to answer questions with data.', exampleTasks: ['Prepare data', 'Evaluate models', 'Communicate findings'], relevantFields: ['Computer Science', 'Mathematics', 'Physics'] },
      { name: 'Technical product', description: 'Set direction for technical products by connecting users, systems and delivery choices.', exampleTasks: ['Research needs', 'Prioritise work', 'Measure outcomes'], relevantFields: ['Computer Science', 'Engineering', 'Physics'] },
      { name: 'Research and operations', description: 'Develop new computing methods or keep complex services secure and reliable.', exampleTasks: ['Run experiments', 'Monitor systems', 'Investigate incidents'], relevantFields: ['Computer Science', 'Mathematics', 'Engineering'] },
    ],
    backgroundFits: [
      { field: 'Computer Science', directions: ['Software', 'Machine learning', 'Infrastructure', 'Security'] },
      { field: 'Mathematics', directions: ['Algorithms', 'Optimisation', 'Statistics', 'Data science'] },
      { field: 'Engineering', directions: ['Embedded systems', 'Platforms', 'Reliability', 'Technical product'] },
      { field: 'Physics', directions: ['Simulation', 'Scientific computing', 'Imaging', 'Quantitative modelling'] },
    ],
    exampleProjects: ['Design a service that remains reliable when one dependency fails.', 'Evaluate whether a model improves a real user decision.', 'Reduce the time researchers spend preparing experimental data.', 'Prototype an accessible workflow for a complex technical tool.'],
    studentEntryPoints: ['Build projects that solve a defined user or research problem.', 'Show testing, documentation and iteration—not only a finished demo.', 'Contribute to open-source, society or research software where appropriate.', 'Look for internships across engineering, data, product or infrastructure.'],
  },
};
