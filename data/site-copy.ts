export const staticPageCopy = {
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
    intro: 'STEMTRACK separates opportunity facts, editorial exploration links and personalised recommendations so you can judge each one appropriately.',
    sections: [
      ['Opportunity information', 'Opportunity records organise factual details supplied by a programme or employer, such as location, eligibility, deadline and source. The current records are labelled demonstrations and include no invented application routes. A live record should be checked against its official source before you act.'],
      ['Editorial connections', 'Connections between careers, industries, employers and Insights are starting points for exploration. A company–career connection describes related work; it does not mean the company has a current vacancy.'],
      ['Personalised recommendations', 'My Track compares the preferences stored on your device with the subjects, work styles, industries and locations connected to each item. The results are navigation aids, not guarantees of eligibility, suitability or hiring outcomes.'],
      ['Verification', 'A verified live opportunity can show its official source, last-reviewed date, deadline and application route. STEMTRACK does not claim continuous monitoring or automated collection, so confirm important details with the employer.'],
    ],
  },
  privacy: {
    eyebrow: 'PRIVACY',
    title: 'Local preferences, minimal data.',
    intro: 'You can use STEMTRACK without an account. Your personalisation choices and saved items stay in this browser.',
    sections: [
      ['On this device', 'My Track preferences and saved items are stored locally in your browser. You can edit preferences, reset your profile or remove individual saved items at any time. They are not synced to an account or stored in a personal cloud profile.'],
      ['What is not collected', 'STEMTRACK does not currently collect applications, payments, uploaded documents or account credentials. If those capabilities are introduced, this notice must be updated before they are used.'],
    ],
  },
  contact: {
    eyebrow: 'CONTACT',
    title: 'Help improve the map.',
    intro: 'Thoughtful feedback can make career information clearer, more useful and more accurate.',
    sections: [
      ['Data corrections', 'If you spot information that may be outdated or inaccurate, keep a note of the page, the issue and a reliable source that supports the correction.'],
      ['Product feedback', 'The most useful feedback describes what you were trying to understand, where the journey became unclear and what information would have helped you decide. A monitored contact channel is not yet available and will be added here before public feedback is invited.'],
    ],
  },
} as const;

export type StaticPageKind = keyof typeof staticPageCopy;
