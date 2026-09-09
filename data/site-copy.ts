export const staticPageCopy = {
  about: {
    eyebrow: 'OUR PURPOSE',
    title: 'Better maps make better careers.',
    intro: 'STEMTRACK connects careers, employers, industries and possible next steps so STEM students can explore with greater clarity.',
    sections: [
      ['A wider view', 'Start with your subject or the way you like to work, then follow the connections between roles, sectors and employers. The aim is to reveal credible directions without narrowing you to one prescribed answer.'],
      ['Useful limits', 'STEMTRACK helps you explore; it does not guarantee suitability, eligibility or hiring outcomes. Use it to form better questions, then check important details with the official employer.'],
    ],
  },
  methodology: {
    eyebrow: 'METHODOLOGY / DATA',
    title: 'Clear about what the data can support.',
    intro: 'STEMTRACK separates opportunity facts, editorial exploration links and personalised recommendations so you can judge each one appropriately.',
    sections: [
      ['Opportunity information', 'Opportunity records organise factual details from official employer or programme sources, such as location, eligibility, deadline and application route. Verified opportunities display an official source and last-reviewed date. Review the employer’s current listing before you act.'],
      ['Editorial connections', 'Connections between careers, industries, employers and Insights are starting points for exploration. A company–career connection describes related work; it does not mean the company has a current vacancy.'],
      ['Personalised recommendations', 'My Track compares the preferences stored on your device with the subjects, work styles, industries and locations connected to each item. The results are navigation aids, not guarantees of eligibility, suitability or hiring outcomes.'],
      ['Verification', 'Opportunities are published after their source and key details have been reviewed. STEMTRACK does not guarantee eligibility or that a listing remains open, and does not claim continuous monitoring. Confirm current requirements and availability with the employer.'],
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
      ['Product feedback', 'The most useful feedback describes what you were trying to understand, where the journey became unclear and what information would have helped you decide.'],
    ],
  },
} as const;

export type StaticPageKind = keyof typeof staticPageCopy;
