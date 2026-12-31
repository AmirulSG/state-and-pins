# State & Pins

**Learn the logic behind games by wiring blocks, watching them run, and building a small game of your own.**

[Open State & Pins](https://amirulsg.github.io/state-and-pins/). It is free, with nothing to install and no sign-up.

![The main menu, with a small 3D scene that runs on five variables](images/menu.jpg)

State & Pins teaches programming logic to people who want to make games. It was made for Level 3 Games Development learners (age 16 and over) who are about to start Unreal Engine 5 Blueprints or Unity C#, and it works for anyone new to programming.

Learners do not type code to begin with. They join blocks together, press Play, and see each value change. Once a rule works, they can read the same rule as a Blueprint and as Unity C#.

## What is inside

| Part | What it does |
| --- | --- |
| **28 levels** | Each one is a game rule that is broken or missing. Learners read a short lesson, predict what will happen, build it, and then match it to Unreal and Unity. Early levels show each step, help fades as they go on, and every level ends with a harder question. |
| **My Game** | An editor with over 100 kinds of block. Learners write the rules for a small 3D game, draw its rooms, and make their own objects, functions and variables. An Enum gives them a simple state machine. |
| **Models, colours and sounds** | Optional tools inside My Game. Learners build a model from parts or bring in a `.glb`, `.obj` or `.stl` file, animate it with keys, mix their own colours, and make, record or bring in sounds. |
| **Mechanics** | 16 things to build in My Game, such as a dash, a shop, a boss fight, and guards that can see or hear. Each has hints that open one at a time. |
| **Block guide** | 75 short lessons on data types and blocks. Most have a film with sound, and something to try. An idea map shows how they connect. |
| **Bug lab** | 10 broken games. Learners make the bug happen, find the block to blame, and fix it. |
| **Arcade** | 10 finished games to play, then open up and change. |
| **Tests** | One for each of the first two chapters. Learners predict, repair and wire things, as well as answering questions. |
| **Take it further** | 7 projects for Unreal Engine 5 and Unity 6, "two ways to build it" questions, and a game jam. |

![A solved level: blocks for a shopkeeper, joined by wires, next to the live game state](images/level.jpg)

![My Game: the rule for "An enemy hears a noise"](images/my-game.jpg)

![The animation editor, with a robot that waves its arm](images/making.jpg)

![Playing a game made in My Game, where taking a coin makes a noise that a guard hears](images/playing.jpg)

## Ideas it covers

- **Data types:** Boolean, Integer, Float, String, Array, Vector, Enum and Object reference
- **Flow:** events, Branch, loops, Switch, functions with inputs and return values, timers and cooldowns
- **Working with objects:** variables, components, references, Is Valid, interfaces and event dispatchers
- **Game ideas:** state machines, line of sight, area effects, waves, trigger boxes, dialogue choices, sound and game feel
- **How things look and move:** models and parts, materials, animation and keys

## Use it in a lesson

- **On the web:** share the link above. Learners need a computer with a keyboard and a current browser. It was tested in a Chromium browser, which is what Chrome and Edge are built on.
- **Without internet:** select **Code**, then **Download ZIP**. Unzip it and double-click `index.html`. Keep the files together.
- **As one file:** `state-and-pins-one-file.html` holds everything except the 3D films. It suits a shared drive, Moodle or Canvas.

There are ten ready-made lesson plans. The notes at the top of `index.html` are written for lecturers. They explain how to find the plans, link straight to one level, embed the site, and more.

**Privacy:** progress is saved in the learner's own browser. The site has no accounts, no cookies and no tracking, and it does not send a learner's work anywhere. A game is only shared if a learner copies its code or link, or saves it as a file. That includes any sound they recorded for it.

**Accessibility:** everything can be done with a keyboard. There is a dark mode and a Sound button, and films have captions. Lessons and captions can be read aloud if the browser has a voice. If a computer asks for less motion, films become still pictures.

## How it is built

Plain HTML, CSS and JavaScript, with no libraries, no build step and no server. The 3D views use a small WebGL renderer that is part of the project. The page makes every sound of its own, so there are no sound files.

| File | What it holds |
| --- | --- |
| `index.html` | Notes for lecturers, and the order that the files load in |
| `styles.css` | Colours, sizes and layout |
| `levels.js` | Data types, pictures and the 28 levels |
| `game-rules.js` | What each block does, the world of My Game, goals, arcade games and mechanics |
| `engine-code.js` | How a rule turns into a Blueprint and into Unity C# |
| `lessons.js` | Lessons, films, test questions, bugs, engine projects and lesson plans |
| `screens.js` | Saving, moving around, and most of the screens |
| `my-game.js` | The My Game editor |
| `making.js` | Making sounds, colours, models and animations for My Game |
| `sound.js` | Every sound, loop and tune |
| `play.js` | Drawing and playing the game, the tests and the summary |
| `clips/` | 54 short 3D films |
| `images/` | The pictures on this page |

To change something, edit its file and reload the page. The notes at the top of `index.html` say which list holds which content. If the site is online, change the `?v=` numbers at the bottom of `index.html` too, so that browsers fetch the new copy.
