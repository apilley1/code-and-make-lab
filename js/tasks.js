// Skills tasks: input, process, output; algorithms; control structures; reviewing
// code you did not write; and the design project.

import { PIXEL_PET } from "./guided.js";
import {
  STEPS_NAME_BADGE, STEPS_ANIMATION, STEPS_MOOD, STEPS_COUNTER, STEPS_REVIEW,
  NIGHT_LIGHT, REACTION_GAME, RADIO_MESSAGES,
} from "./tutorials.js";

// Groups in the task list. Skills tasks have step-by-step tutorials AND the
// teacher's checkpoints; their step progress is kept separately from the ticks.

export const FREE_TASK = "free";

export const TASKS = [
  {
    id: FREE_TASK,
    group: "free",
    title: "Free coding",
    skill: "Your own program",
    goal: "Code anything you like. Pick a task from the list when your teacher asks.",
    checkpoints: [],
    starter: `# My micro:bit program
from microbit import *

display.scroll("Hi")
`,
  },
  { ...PIXEL_PET, group: "guided" },
  NIGHT_LIGHT,
  REACTION_GAME,
  RADIO_MESSAGES,
  {
    id: "ipo-name-badge",
    group: "skills",
    steps: STEPS_NAME_BADGE,
    towardsProject: "In your project: you'll list every input, process and output in your plan (Project, stage 2: Researching and planning).",
    title: "1. Name badge (input, process, output)",
    skill: "Input, process, output (IPO)",
    goal: "Make a name badge. Pressing button A scrolls your name. Pressing button B shows a picture. Label the input, process and output in comments.",
    checkpoints: [
      "My name scrolls when I press button A",
      "A picture shows when I press button B",
      "I wrote comments that label the INPUT, PROCESS and OUTPUT",
      "I tested it in the simulator and on a real micro:bit",
    ],
    starter: `# Task 1: Name badge
# INPUT:   ?
# PROCESS: ?
# OUTPUT:  ?
from microbit import *

while True:
    if button_a.was_pressed():
        display.scroll("Your name")
    # Add button B here
`,
  },
  {
    id: "algorithm-animation",
    group: "skills",
    steps: STEPS_ANIMATION,
    towardsProject: "In your project: you'll write algorithms for four functions as numbered steps before coding (Project, stage 2: Researching and planning).",
    title: "2. Animation (algorithms and sequence)",
    skill: "Algorithms and sequence",
    goal: "Write an algorithm as numbered steps first, then code an animation of at least four frames that plays in the right order.",
    checkpoints: [
      "I wrote my algorithm as numbered steps in comments before coding",
      "My animation has at least four frames",
      "The frames play in the order my algorithm says",
      "I changed the sleep() times and explained what they do",
    ],
    starter: `# Task 2: Animation
# My algorithm:
# 1.
# 2.
# 3.
# 4.
from microbit import *

display.show(Image.HEART)
sleep(500)
display.show(Image.HEART_SMALL)
sleep(500)
`,
  },
  {
    id: "selection-mood",
    group: "skills",
    steps: STEPS_MOOD,
    towardsProject: "In your project: most features need a decision. Which if/elif/else will your project use?",
    title: "3. Mood meter (selection: if, elif, else)",
    skill: "Selection",
    goal: "Show a different face for button A, button B, and both buttons together. Show a neutral face when nothing is pressed.",
    checkpoints: [
      "Button A shows one face, button B another",
      "Pressing A and B together shows a third face",
      "Nothing pressed shows a neutral face (else)",
      "I can explain why the order of my if/elif tests matters",
    ],
    starter: `# Task 3: Mood meter
from microbit import *

while True:
    if button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    else:
        display.show(Image.MEH)
    # Where should the test for BOTH buttons go?
`,
  },
  {
    id: "iteration-counter",
    group: "skills",
    steps: STEPS_COUNTER,
    towardsProject: "In your project: a forever loop and a variable will keep track of what's happening (scores, counts, timers).",
    title: "4. Step counter (iteration and variables)",
    skill: "Iteration and variables",
    goal: "Count steps using shake. Button A shows the count. Button B resets it to zero.",
    checkpoints: [
      "A variable stores the count",
      "Shaking adds one to the count",
      "Button A shows the count, button B resets it",
      "I can point to the loop and explain why it runs forever",
    ],
    starter: `# Task 4: Step counter
from microbit import *

steps = 0

while True:
    if accelerometer.was_gesture("shake"):
        steps = steps + 1
    # Show the count on button A
    # Reset on button B
`,
  },
  {
    id: "review-dice",
    group: "skills",
    steps: STEPS_REVIEW,
    towardsProject: "In your project: you'll test against your success criteria and fix what fails (Project, stage 4a: Testing). Ask someone to review your code the same way.",
    title: "5. Review code you didn't write (dice)",
    skill: "Reading, testing and debugging code",
    goal: "This dice program was written by someone else and has three bugs. Predict what it will do before you run it. Then find and fix the bugs, and record what you found.",
    checkpoints: [
      "I wrote my prediction in a comment before running it",
      "I found bug 1 and explained it in a comment",
      "I found bug 2 and explained it in a comment",
      "I found bug 3 and explained it in a comment",
      "The dice shows a number from 1 to 6 each time I shake it",
    ],
    starter: `# Task 5: Review this dice program
# My prediction (before running):
#
from microbit import *
import random

while True:
    if accelerometer.was_gesture("shake")
        roll = random.randint(0, 6)
        display.show(rol)
`,
  },
  {
    id: "project",
    title: "My project",
    skill: "Designing, coding and testing a solution",
    goal: "Plan your project with IPO and algorithms for four functions, then build and test it one function at a time.",
    checkpoints: [
      "My IPO plan is in the comments at the top",
      "My algorithms for four functions are written as steps",
      "Function 1 works and is tested",
      "Function 2 works and is tested",
      "I asked someone else to test it and fixed what they found",
    ],
    starter: `# My micro:bit project
# Plan in the Project tab, then press "Put my plan into my code".
from microbit import *

while True:
    pass
`,
  },
];

export const GROUP_LABELS = { free: "Free coding", guided: "Guided projects", skills: "Skills tasks" };

// Where a task's tutorial progress is kept: tasks with checkpoints keep steps apart.
export const stepsKey = (task) => (task.checkpoints?.length ? `${task.id}#steps` : task.id);

export const taskById = (id) => TASKS.find((t) => t.id === id) ?? TASKS[0];
