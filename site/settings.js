// Site-wide settings a teacher can change. The coding page's own settings
// (blocks class code, coding AI tutor link) are in js/config.js, and Robot
// Ready's (robot AI tutor link) are in robot-ready/js/config.js.
export const site = {
  name: "Code and Make Lab",

  // Class code that opens Robot Ready. Until a student types it, Robot Ready
  // shows as locked in the menu, so students start with coding.
  // Set to "" to open Robot Ready for everyone.
  // Anyone can read this in the page source: it's a classroom nudge, not security.
  robotReadyCode: "CHANGE-ME-ROBOT",

  // The default class AI tutors (here, Cogniti agents; any AI tool's share link works). The site only links to them, in a new
  // tab: students build a prompt, copy it and paste it in. Nothing is sent
  // automatically. Leave one empty to hide its "open the tutor" buttons.
  codingTutorUrl: "",
  robotTutorUrl: "",

  // Other schools can connect their own AI tutors, from any AI tool their school
  // uses, without changing any files: a teacher makes a class link on the Help
  // page (For teachers > Make a class link) and students open it once.
  // Links to these known education AI tools are accepted straight away.
  // Any other https address is accepted only after the student sees its
  // address and confirms it came from their teacher (set otherTutorHosts to
  // false to refuse them instead).
  allowSchoolTutors: true,
  tutorHosts: [
    "cogniti.ai",                 // Cogniti (Australian universities)
    "education.nsw.gov.au",       // NSWEduChat (NSW Department of Education)
    "education.sa.gov.au",        // EdChat (SA Department for Education)
    "chatgpt.com",                // ChatGPT, including custom GPTs and ChatGPT Edu
    "gemini.google.com",          // Google Gemini and Gems
    "copilot.microsoft.com",      // Microsoft Copilot
    "m365.cloud.microsoft",       // Microsoft 365 Copilot
    "claude.ai",                  // Claude
    "khanacademy.org",            // Khanmigo
    "magicschool.ai",             // MagicSchool student rooms
    "schoolai.com",               // SchoolAI spaces
  ],
  otherTutorHosts: true,
};

// Class settings. A teacher can also change these for their own class, without
// editing files, with a class link (Help > For teachers > Class link).
export const classDefaults = {
  // Focus streak: a small timer in the menu bar that counts minutes on task.
  // Switching to another tab starts a new streak; AI tutor, MakeCode and
  // micro:bit help links count as on task. It never locks or penalises anyone,
  // and nothing is sent anywhere: it is saved with the student's work.
  focusStreak: true,
  // Pacing: tutorial steps and tasks open in order, each one after
  // "Check my code" passes on the one before. Off = students can jump around.
  pacing: false,
};

// Remembered in this browser once the code is entered.
export const ROBOT_UNLOCK_KEY = "code-and-make-lab:robot-ready-unlocked";
