export type EducationStage='School / Sixth Form'|'Undergraduate'|'Master’s'|'PhD / Doctoral'|'Graduate / Early Career';
export type UndergraduateYear='First year'|'Second year'|'Penultimate year'|'Final year';
export type WorkStyle='Discover & Research'|'Build & Engineer'|'Analyse & Model'|'Advise & Strategise'|'Treat & Care'|'Invest & Commercialise'|'Teach & Communicate'|'Protect & Regulate';
export type OpportunityStatus='Open'|'Closing soon'|'Rolling'|'Closed';
export type CompanyType='Corporate'|'Consultancy'|'Investment firm'|'Research organization'|'Technology company'|'Healthcare company'|'Industrial company';

export interface Opportunity {
  id:string; slug:string; title:string; companyId?:string; companyName:string; summary:string; description:string;
  opportunityType:string; industries:string[]; stemFields:string[]; educationStages:EducationStage[];
  undergraduateYears:UndergraduateYear[]; locations:string[]; workFormat:'On-site'|'Hybrid'|'Remote'|'Varies';
  deadline?:string; applicationUrl?:string; sourceUrl?:string; lastVerified?:string;
  featured:boolean; isDemo:boolean; createdAt:string; programmeDetails:string[]; tags:string[];
}

export interface CareerPathwayRoute { title:string; steps:string[] }
export interface Career {
  id:string; slug:string; title:string; summary:string; description:string; workStyles:WorkStyle[]; stemFields:string[];
  industries:string[]; typicalTasks:string[]; projectExample:string; skills:string[]; educationRoutes:string[];
  postgraduateStudy:string; exampleCompanyIds:string[]; pathwaySteps:CareerPathwayRoute[]; competitiveness:string;
  relatedCareerIds:string[]; tags:string[];
}

export interface Industry {
  id:string; slug:string; name:string; summary:string; description:string; whyItMatters:string; stemFields:string[];
  careerIds:string[]; companyIds:string[]; subsectors:string[]; keyTechnologies:string[]; careerFunctions:string[];
  relatedInsightIds:string[]; tags:string[];
}

export interface ArticleSection { heading:string; paragraphs:string[]; callout?:string }
export interface Insight {
  id:string; slug:string; title:string; standfirst:string; category:string; publishedDate:string; readingTime:number;
  featured:boolean; bodySections:ArticleSection[]; relatedCareerIds:string[]; relatedIndustryIds:string[];
  relatedCompanyIds:string[]; relatedOpportunityIds:string[]; tags:string[];
}

export interface Company{ id:string;slug:string;name:string;shortDescription:string;industries:string[];stemFields:string[];careerFunctions:string[];locations:string[];headquarters:string;companyType:CompanyType;website?:string;websiteVerified?:boolean;opportunityTypes:string[];studentFriendly:boolean;featured:boolean;tags:string[];gulfPresence:boolean;ukPresence:boolean;researchHeavy:boolean;commercialRoles:boolean;technicalRoles:boolean }
export interface Preferences{stage:EducationStage[];undergraduateYears:UndergraduateYear[];fields:string[];work:WorkStyle[];industries:string[];locations:string[];opportunityTypes:string[]}
