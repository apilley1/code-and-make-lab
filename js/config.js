import { tutorUrl } from "../site/tutors.js";

// Settings a teacher can change without touching the rest of the code.
export const config = {
  // Link to the class AI tutor for coding. Set it in site/settings.js
  // (codingTutorUrl); a school's own tutor from a class link wins. Students
  // paste the prompt they built: nothing is sent automatically.
  assistantUrl: tutorUrl("coding"),

  // Class code that unlocks blocks mode (MakeCode) for students who need it.
  // Anyone can read this in the page source: it's a classroom nudge, not security.
  blocksPasscode: "CHANGE-ME",
  makecodeUrl: "https://makecode.microbit.org",

  // Editor version on python.microbit.org ("3" is the current editor).
  editorVersion: "3",

  // Starter code and tasks are in js/tasks.js.

  // Where the first version of the page kept code (read once, to carry it over).
  storageKey: "code-and-make-lab:project",
};
