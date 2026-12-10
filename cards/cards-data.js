// Code cards: each idea in MakeCode blocks and in micro:bit Python, side by side.
// Blocks are written as nested lists so the page can draw them in MakeCode's
// drawer colours: [drawer, "block text", [inner blocks...]]. Drawer names match
// MakeCode's toolbox. Python uses the micro:bit Python Editor (MicroPython).
export const DRAWERS = {
  Basic: "#1E90FF", Input: "#D400D4", Music: "#E63022", Led: "#5C2D91", Radio: "#E3008C",
  Loops: "#00AA00", Logic: "#00A4A6", Variables: "#DC143C", Math: "#9400D3", Functions: "#3455DB", Text: "#B8860B",
};

export const GROUPS = [
  { id: "output", title: "Show things (outputs)" },
  { id: "input", title: "Buttons and sensors (inputs)" },
  { id: "control", title: "Algorithms: sequence, selection and iteration" },
  { id: "data", title: "Variables and numbers" },
  { id: "more", title: "Sound and radio" },
];

export const CARDS = [
  // ---------- outputs ----------
  {
    id: "scroll", group: "output", title: "Scroll a message", skill: "Output, sequence",
    blocks: [["Basic", "on start", [["Basic", 'show string "Hi!"']]]],
    python: `from microbit import *\n\ndisplay.scroll("Hi!")`,
    note: "In Python, code at the top level runs once when the micro:bit starts, like the on start block.",
  },
  {
    id: "number", group: "output", title: "Show a number", skill: "Output",
    blocks: [["Basic", "on start", [["Basic", "show number 42"]]]],
    python: `from microbit import *\n\ndisplay.scroll(42)`,
    note: "display.scroll() works for numbers too. display.show(7) shows a single digit without scrolling.",
  },
  {
    id: "icon", group: "output", title: "Show a picture", skill: "Output",
    blocks: [["Basic", "on start", [["Basic", "show icon ♥"]]]],
    python: `from microbit import *\n\ndisplay.show(Image.HEART)`,
    note: "Other built-in images: Image.HAPPY, Image.SAD, Image.YES, Image.NO, Image.DUCK, Image.SKULL…",
  },
  {
    id: "leds", group: "output", title: "Draw your own picture", skill: "Output, data",
    blocks: [["Basic", "on start", [["Basic", "show leds  ⬚■⬚■⬚ / ■■■■■ / ■■■■■ / ⬚■■■⬚ / ⬚⬚■⬚⬚"]]]],
    python: `from microbit import *\n\nheart = Image("09090:"\n              "99999:"\n              "99999:"\n              "09990:"\n              "00900")\ndisplay.show(heart)`,
    note: "Each row is five numbers: 0 is off and 9 is brightest. Rows are separated by colons.",
  },
  {
    id: "plot", group: "output", title: "Turn on one LED", skill: "Output, coordinates",
    blocks: [["Basic", "on start", [["Led", "plot x 2 y 0"], ["Basic", "pause (ms) 500"], ["Led", "unplot x 2 y 0"]]]],
    python: `from microbit import *\n\ndisplay.set_pixel(2, 0, 9)\nsleep(500)\ndisplay.set_pixel(2, 0, 0)`,
    note: "x goes across (0 to 4), y goes down (0 to 4). In Python the third number is the brightness, 0 to 9.",
  },
  {
    id: "animation", group: "output", title: "Animation (sequence and pause)", skill: "Algorithms: sequence",
    blocks: [["Basic", "forever", [["Basic", "show icon ♥"], ["Basic", "pause (ms) 500"], ["Basic", "show icon ♡ (small heart)"], ["Basic", "pause (ms) 500"]]]],
    python: `from microbit import *\n\nwhile True:\n    display.show(Image.HEART)\n    sleep(500)\n    display.show(Image.HEART_SMALL)\n    sleep(500)`,
    note: "pause and sleep use milliseconds: 1000 ms is one second. while True: is Python's forever loop.",
  },
  {
    id: "brightness", group: "output", title: "Fade an LED (brightness)", skill: "Output, iteration",
    blocks: [["Basic", "forever", [["Loops", "for index from 0 to 9", [["Led", "plot x 2 y 2 brightness  index × 28"], ["Basic", "pause (ms) 100"]]]]]],
    python: `from microbit import *\n\nwhile True:\n    for b in range(10):\n        display.set_pixel(2, 2, b)\n        sleep(100)`,
    note: "Careful: MakeCode brightness goes from 0 to 255, but Python brightness only goes from 0 to 9. Index × 28 stretches 0 to 9 across 0 to 252.",
  },

  // ---------- inputs ----------
  {
    id: "button", group: "input", title: "Do something when a button is pressed", skill: "Input, events",
    blocks: [["Input", "on button A pressed", [["Basic", "show icon ☺ (happy)"]]], ["Input", "on button B pressed", [["Basic", "show icon ☹ (sad)"]]]],
    python: `from microbit import *\n\nwhile True:\n    if button_a.was_pressed():\n        display.show(Image.HAPPY)\n    if button_b.was_pressed():\n        display.show(Image.SAD)`,
    note: "Big difference: blocks use event blocks that wait for the press. Python checks the buttons again and again inside while True.",
  },
  {
    id: "both", group: "input", title: "Both buttons together", skill: "Input, selection (and)",
    blocks: [["Input", "on button A+B pressed", [["Basic", 'show string "Both!"']]]],
    python: `from microbit import *\n\nwhile True:\n    if button_a.is_pressed() and button_b.is_pressed():\n        display.scroll("Both!")\n        sleep(200)`,
    note: "is_pressed() is true while the button is held down. was_pressed() is true once for each press.",
  },
  {
    id: "shake", group: "input", title: "Shake (gestures)", skill: "Input, accelerometer",
    blocks: [["Input", "on shake", [["Basic", "show icon ✕ (surprised)"]]]],
    python: `from microbit import *\n\nwhile True:\n    if accelerometer.was_gesture("shake"):\n        display.show(Image.SURPRISED)`,
    note: 'Other gestures: "up", "down", "left", "right", "face up", "face down", "freefall".',
  },
  {
    id: "logo", group: "input", title: "Touch the logo (micro:bit V2)", skill: "Input",
    blocks: [["Input", "on logo pressed", [["Basic", "show icon ♥"]]]],
    python: `from microbit import *\n\nwhile True:\n    if pin_logo.is_touched():\n        display.show(Image.HEART)\n    else:\n        display.clear()`,
    note: "The touch logo is the gold face on the front. It only works on a micro:bit V2.",
  },
  {
    id: "light", also: ["Input"], group: "input", title: "Light sensor (night light)", skill: "Input, selection",
    blocks: [["Basic", "forever", [["Logic", "if  light level  < 50  then", [["Basic", "show icon ■ (all on)"]]], ["Logic", "else", [["Basic", "clear screen"]]]]]],
    python: `from microbit import *\n\nwhile True:\n    if display.read_light_level() < 50:\n        display.show(Image("99999:" * 5))\n    else:\n        display.clear()\n    sleep(200)`,
    note: "The LEDs also measure light. 0 is dark and 255 is very bright. Shine a torch on it to test.",
  },
  {
    id: "temp", group: "input", title: "Temperature", skill: "Input, data",
    blocks: [["Input", "on button A pressed", [["Basic", "show number  temperature (°C)"]]]],
    python: `from microbit import *\n\nwhile True:\n    if button_a.was_pressed():\n        display.scroll(temperature())`,
    note: "It measures the chip's temperature in °C, which is close to the room's temperature.",
  },
  {
    id: "tilt", also: ["Input"], group: "input", title: "Tilt (accelerometer)", skill: "Input, selection",
    blocks: [["Basic", "forever", [["Logic", "if  acceleration (mg) x  > 300  then", [["Basic", 'show arrow East']]], ["Logic", "else if  acceleration (mg) x  < -300  then", [["Basic", "show arrow West"]]]]]],
    python: `from microbit import *\n\nwhile True:\n    x = accelerometer.get_x()\n    if x > 300:\n        display.show(Image.ARROW_E)\n    elif x < -300:\n        display.show(Image.ARROW_W)\n    sleep(100)`,
    note: "Flat is about 0. Tilting right gives positive x, tilting left gives negative x.",
  },
  {
    id: "compass", group: "input", title: "Compass", skill: "Input, data",
    blocks: [["Input", "on button A pressed", [["Basic", "show number  compass heading (°)"]]]],
    python: `from microbit import *\n\ncompass.calibrate()\nwhile True:\n    if button_a.was_pressed():\n        display.scroll(compass.heading())`,
    note: "The first time, the micro:bit asks you to tilt it to fill the screen. That calibrates the compass. 0 is north.",
  },
  {
    id: "sound", also: ["Input"], group: "input", title: "Sound level (micro:bit V2)", skill: "Input",
    blocks: [["Basic", "forever", [["Logic", "if  sound level  > 128  then", [["Basic", "show icon ☺ (happy)"]]]]]],
    python: `from microbit import *\n\nwhile True:\n    if microphone.sound_level() > 128:\n        display.show(Image.HAPPY)\n        sleep(500)\n        display.clear()`,
    note: "The microphone is a V2 feature. 0 is silent and 255 is very loud.",
  },
  {
    id: "pins", group: "input", title: "Touch the pins", skill: "Input, events",
    blocks: [["Input", "on pin P0 pressed", [["Basic", "show icon ♥"]]]],
    python: `from microbit import *\n\nwhile True:\n    if pin0.is_touched():\n        display.show(Image.HEART)\n    else:\n        display.clear()`,
    note: "Hold GND (ground) with one hand and touch P0 with the other, so your body completes the circuit. On a V1, use the GND pin. A V2 also works if you touch the pins with a dry finger.",
  },
  {
    id: "loud", also: ["Logic", "Variables"], group: "input", title: "Clap switch (micro:bit V2)", skill: "Input, events, selection",
    blocks: [["Basic", "on start", [["Variables", "set lightOn to false"]]], ["Input", "on loud sound", [["Variables", "set lightOn to  not lightOn"], ["Logic", "if  lightOn  then", [["Basic", "show icon ■ (all on)"]]], ["Logic", "else", [["Basic", "clear screen"]]]]]],
    python: `from microbit import *\n\nlight_on = False\nwhile True:\n    if microphone.was_event(SoundEvent.LOUD):\n        light_on = not light_on\n        if light_on:\n            display.show(Image("99999:" * 5))\n        else:\n            display.clear()\n    sleep(50)`,
    note: "Clap to turn the screen on, clap again to turn it off. The microphone is a V2 feature, so this card does not work on a V1.",
  },

  // ---------- control ----------
  {
    id: "forever", also: ["Math"], group: "control", title: "Forever (repeat for ever)", skill: "Iteration",
    blocks: [["Basic", "forever", [["Basic", "show number  pick random 1 to 6"], ["Basic", "pause (ms) 1000"]]]],
    python: `from microbit import *\nimport random\n\nwhile True:\n    display.show(random.randint(1, 6))\n    sleep(1000)`,
    note: "Everything indented under while True: repeats. Indent with the Tab key (4 spaces).",
  },
  {
    id: "repeat", group: "control", title: "Repeat a number of times", skill: "Iteration (counted loop)",
    blocks: [["Basic", "on start", [["Loops", "repeat 3 times", [["Basic", "show icon ♥"], ["Basic", "clear screen"]]], ["Basic", 'show string "Done"']]]],
    python: `from microbit import *\n\nfor i in range(3):\n    display.show(Image.HEART)\n    sleep(300)\n    display.clear()\n    sleep(300)\ndisplay.scroll("Done")`,
    note: "range(3) counts 0, 1, 2: that's three times. Code that is not indented runs after the loop finishes.",
  },
  {
    id: "count", group: "control", title: "Count with a loop variable", skill: "Iteration, variables",
    blocks: [["Basic", "on start", [["Loops", "for index from 0 to 9", [["Basic", "show number  index"]]]]]],
    python: `from microbit import *\n\nfor index in range(10):\n    display.show(index)\n    sleep(500)`,
    note: "Watch out: the blocks loop includes 9, and range(10) also stops at 9. range(1, 11) counts 1 to 10.",
  },
  {
    id: "if", also: ["Math"], group: "control", title: "If … else (selection)", skill: "Selection",
    blocks: [["Input", "on button A pressed", [["Logic", "if  pick random true or false  then", [["Basic", 'show string "Yes"']]], ["Logic", "else", [["Basic", 'show string "No"']]]]]],
    python: `from microbit import *\nimport random\n\nwhile True:\n    if button_a.was_pressed():\n        if random.randint(0, 1) == 1:\n            display.scroll("Yes")\n        else:\n            display.scroll("No")`,
    note: "Use == to compare (is it equal?). A single = stores a value in a variable.",
  },
  {
    id: "while", group: "control", title: "Repeat while something is true", skill: "Iteration (condition)",
    blocks: [["Basic", "on start", [["Loops", "while  not  button A is pressed  do", [["Basic", "show icon ⏸ (asleep)"]]], ["Basic", "show icon ☺ (happy)"]]]],
    python: `from microbit import *\n\nwhile not button_a.is_pressed():\n    display.show(Image.ASLEEP)\n    sleep(100)\ndisplay.show(Image.HAPPY)`,
    note: "The loop keeps going until the condition becomes false: here, until you press A.",
  },
  {
    id: "function", group: "control", title: "Make your own function", skill: "Algorithms, decomposition",
    blocks: [["Functions", "function wink", [["Basic", "show icon ☺ (happy)"], ["Basic", "pause (ms) 300"], ["Basic", "show leds (wink)"]]], ["Input", "on button A pressed", [["Functions", "call wink"]]]],
    python: `from microbit import *\n\ndef wink():\n    display.show(Image.HAPPY)\n    sleep(300)\n    display.show(Image("00000:09090:00000:90009:09990"))\n\nwhile True:\n    if button_a.was_pressed():\n        wink()`,
    note: "Define the function first (def), then call it by name with brackets: wink().",
  },

  // ---------- data ----------
  {
    id: "variable", group: "data", title: "Keep score (variables)", skill: "Variables",
    blocks: [["Basic", "on start", [["Variables", "set score to 0"]]], ["Input", "on button A pressed", [["Variables", "change score by 1"], ["Basic", "show number  score"]]]],
    python: `from microbit import *\n\nscore = 0\nwhile True:\n    if button_a.was_pressed():\n        score = score + 1\n        display.scroll(score)`,
    note: "score = score + 1 means: work out score + 1, then store it back in score. You can also write score += 1.",
  },
  {
    id: "random", also: ["Math"], group: "data", title: "Random numbers (dice)", skill: "Data, randomisation",
    blocks: [["Input", "on shake", [["Basic", "show number  pick random 1 to 6"]]]],
    python: `from microbit import *\nimport random\n\nwhile True:\n    if accelerometer.was_gesture("shake"):\n        display.show(random.randint(1, 6))`,
    note: "random.randint(1, 6) includes both 1 and 6, just like the block. Remember import random at the top.",
  },
  {
    id: "compare", also: ["Input"], group: "data", title: "Compare and combine (and, or, not)", skill: "Selection, logic",
    blocks: [["Basic", "forever", [["Logic", "if  temperature (°C) > 25  and  light level > 100  then", [["Basic", 'show string "Hot and sunny"']]]]]],
    python: `from microbit import *\n\nwhile True:\n    if temperature() > 25 and display.read_light_level() > 100:\n        display.scroll("Hot and sunny")\n    sleep(1000)`,
    note: "Comparisons: <  >  ==  !=  <=  >=. Combine them with and, or, not.",
  },
  {
    id: "list", also: ["Math"], group: "data", title: "Lists", skill: "Data",
    blocks: [["Basic", "on start", [["Variables", 'set pets to  array of "cat" "dog" "fish"']]], ["Input", "on button A pressed", [["Basic", "show string  pets get value at  pick random 0 to 2"]]]],
    python: `from microbit import *\nimport random\n\npets = ["cat", "dog", "fish"]\nwhile True:\n    if button_a.was_pressed():\n        display.scroll(random.choice(pets))`,
    note: "Lists start at position 0. In blocks, lists (arrays) are in the Arrays drawer under Advanced.",
  },
  {
    id: "text", also: ["Text", "Variables"], group: "data", title: "Join text and numbers", skill: "Data, strings",
    blocks: [["Basic", "on start", [["Variables", "set score to 12"], ["Basic", 'show string  join "Score: " score']]]],
    python: `from microbit import *\n\nscore = 12\ndisplay.scroll("Score: " + str(score))`,
    note: "In Python, + joins text but cannot mix text with a number. str(score) turns the number into text first.",
  },
  {
    id: "timer", group: "data", title: "Measure time (stopwatch)", skill: "Data, variables",
    blocks: [["Basic", "on start", [["Variables", "set start to 0"]]], ["Input", "on button A pressed", [["Variables", "set start to  running time (ms)"]]], ["Input", "on button B pressed", [["Basic", "show number  (running time (ms) - start) / 1000"]]]],
    python: `from microbit import *\n\nstart = 0\nwhile True:\n    if button_a.was_pressed():\n        start = running_time()\n    if button_b.was_pressed():\n        display.scroll((running_time() - start) / 1000)`,
    note: "running time (ms) counts milliseconds since the micro:bit started. Press A to start, then B to see the seconds taken.",
  },

  // ---------- sound and radio ----------
  {
    id: "music", group: "more", title: "Play a sound", skill: "Output",
    blocks: [["Input", "on button A pressed", [["Music", "play melody  ba ding"]]], ["Input", "on button B pressed", [["Music", "play tone Middle C for 1 beat"]]]],
    python: `from microbit import *\nimport music\n\nwhile True:\n    if button_a.was_pressed():\n        music.play(music.BA_DING)\n    if button_b.was_pressed():\n        music.pitch(262, 500)`,
    note: "V2 has a built-in speaker. On a V1, connect headphones to pin 0 and GND. 262 Hz is middle C.",
  },
  {
    id: "radio", group: "more", title: "Send a message to another micro:bit", skill: "Networks",
    blocks: [["Basic", "on start", [["Radio", "radio set group 7"]]], ["Input", "on button A pressed", [["Radio", 'radio send string "hi"']]], ["Radio", "on radio received receivedString", [["Basic", "show string  receivedString"]]]],
    python: `from microbit import *\nimport radio\n\nradio.config(group=7)\nradio.on()\nwhile True:\n    if button_a.was_pressed():\n        radio.send("hi")\n    message = radio.receive()\n    if message:\n        display.scroll(message)`,
    note: "Both micro:bits need the same group number (0 to 255). Pick a group nobody else in the room uses.",
  },
];
