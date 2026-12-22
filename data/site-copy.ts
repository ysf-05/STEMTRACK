export const staticPageCopy = {
  about: {
    eyebrow: 'OUR PURPOSE',
    title: 'About STEMTRACK',
    intro:
      'STEMTRACK connects careers, employers, industries and possible next steps so STEM students can explore with greater clarity.',
    sections: [
      [
        'A wider view',
        'Start with your subject or the way you like to work, then follow the connections between roles, sectors and employers. The aim is to reveal credible directions without narrowing you to one prescribed answer.',
      ],
      [
        'Useful limits',
        'STEMTRACK helps you explore; it does not guarantee suitability, eligibility or hiring outcomes. Use it to form better questions, then check important details with the official employer.',
      ],
    ],
  },
  methodology: {
    eyebrow: 'METHODOLOGY / DATA',
    title: 'How we check opportunities',
    intro:
      'STEMTRACK separates opportunity facts, editorial exploration links and personalised recommendations so you can judge each one appropriately.',
    sections: [
      [
        'Opportunity information',
        'Opportunity records organise factual details from official employer or programme sources, such as location, eligibility, deadline and application route. Verified opportunities display an official source and last-reviewed date. Review the employer’s current listing before you act.',
      ],
      [
        'Editorial connections',
        'Follow connections between subjects, careers, industries and employers to explore different types of work. Open Tracker to check current vacancies.',
      ],
      [
        'Personalised recommendations',
        'Path Finder uses your stage, subject and preferences to suggest careers and rank openings. Open a match to see the evidence and any requirements you need to check. Only the employer can confirm eligibility.',
      ],
      [
        'Verification',
        'Opportunities are published after their source and key details have been reviewed. STEMTRACK does not guarantee eligibility or that a listing remains open, and does not claim continuous monitoring. Confirm current requirements and availability with the employer.',
      ],
    ],
  },
  privacy: {
    eyebrow: 'PRIVACY',
    title: 'Privacy and saved data',
    intro:
      'You can use STEMTRACK without an account. Your personalisation choices and saved items stay in this browser.',
    sections: [
      [
        'On this device',
        'This browser stores your preferences, saved roles and searches, application stages, notes and game progress. People sharing this browser profile can read them. To delete a note, clear its text. Removing a bookmark keeps your stage and notes if you save the role again. Clearing STEMTRACK site data removes all of this local information.',
      ],
      [
        'Arcade scores',
        'Practice rounds stay on your device. When the leaderboard is available, timed rounds send the game, start time and solution to check your score. Only Post score shares your nickname, game, day and result. Use a nickname you are happy to make public. Scores can appear on the all-time board until removed. Contact us to request removal. Unpublished rounds expire after an hour and are cleared when a new timed round starts.',
      ],
      [
        'What is not collected',
        'STEMTRACK does not currently collect applications, payments, uploaded documents or account credentials. If those capabilities are introduced, this notice must be updated before they are used.',
      ],
    ],
  },
  contact: {
    eyebrow: 'CONTACT',
    title: 'Help improve the map.',
    intro:
      'Thoughtful feedback can make career information clearer, more useful and more accurate.',
    sections: [
      [
        'Data corrections',
        'If you spot information that may be outdated or inaccurate, keep a note of the page, the issue and a reliable source that supports the correction.',
      ],
      [
        'Product feedback',
        'The most useful feedback describes what you were trying to understand, where the journey became unclear and what information would have helped you decide.',
      ],
    ],
  },
} as const;

export type StaticPageKind = keyof typeof staticPageCopy;
