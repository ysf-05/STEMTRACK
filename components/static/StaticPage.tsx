import { AppLink as Link } from '@/components/shared/AppLink';
import { ArrowRight } from 'lucide-react';

const content = {
  about: {
    eyebrow: 'OUR PURPOSE',
    title: 'Better maps make better careers.',
    intro: 'STEMTRACK connects careers, employers, industries and possible next steps so STEM students can explore with greater clarity.',
    sections: [
      ['A wider view', 'Start with your subject or the way you like to work, then follow the connections between roles, sectors and employers. The aim is to reveal credible directions without narrowing you to one prescribed answer.'],
      ['Useful limits', 'STEMTRACK does not promise eligibility, present sample programmes as live vacancies or replace direct employer research. Use it to form better questions, then verify important details at the source.'],
    ],
  },
  methodology: {
    eyebrow: 'METHODOLOGY / DATA',
    title: 'Clear about what the data can support.',
    intro: 'Trust begins by distinguishing structured examples from verified external opportunities.',
    sections: [
      ['Opportunity records', 'The opportunities currently shown are demonstration records used to explain programme types, eligibility and filters. They are labelled clearly and do not include invented application routes.'],
      ['Verification pattern', 'A live record can carry its original source, last-reviewed date, deadline and status. STEMTRACK does not claim continuous monitoring or automated collection. Always confirm details with the employer.'],
      ['Recommendations', 'Matches use transparent weighted comparisons against the preferences stored on your device. They are navigation aids, not guarantees of eligibility, suitability or hiring outcomes.'],
    ],
  },
  privacy: {
    eyebrow: 'PRIVACY',
    title: 'Local preferences, minimal data.',
    intro: 'You can use STEMTRACK without an account, and your career preferences are not sent to a remote account service.',
    sections: [
      ['On this device', 'My Track preferences and saved items are stored in your browser. You can edit preferences, reset your profile or remove individual saved items at any time.'],
      ['What is not collected', 'STEMTRACK does not currently collect applications, payments, uploaded documents or account credentials. If those capabilities are ever introduced, this notice must be updated before they are used.'],
    ],
  },
  contact: {
    eyebrow: 'CONTACT',
    title: 'Help improve the map.',
    intro: 'Thoughtful feedback can make career information clearer, more useful and more accurate.',
    sections: [
      ['Data corrections', 'If you spot information that may be outdated or inaccurate, keep a note of the page, the issue and a reliable source that supports the correction.'],
      ['Product feedback', 'The most useful feedback describes what you were trying to understand, where the journey became unclear and what information would have helped you decide. A monitored contact channel will be listed here when available.'],
    ],
  },
} as const;

export type StaticPageKind = keyof typeof content;

export function StaticPage({ kind }: { kind: StaticPageKind }) {
  const page = content[kind];
  return <><section className="pagehero static-hero"><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1><p>{page.intro}</p></section><section className="static-content">{page.sections.map(([title, text], index) => <section key={title}><span>{String(index + 1).padStart(2, '0')}</span><div><h2>{title}</h2><p>{text}</p></div></section>)}<Link href="/">Return to STEMTRACK <ArrowRight /></Link></section></>;
}
