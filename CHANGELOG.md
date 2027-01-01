# State & Pins patch notes

## 1 January 2027 · Sequence

Search for **Sequence** in the event graph. Each node starts with three outputs. Click **+ Add output pin** to append another, up to 24 per node. Connect each output to an action or function call. Paths start in numbered order, skipping empty pins. A Delay schedules the rest of its own path; the next output starts immediately.

## 1 January 2027 · Choose a pin type

In My Game, nodes such as Compare, Maths, Append and For Each Loop now have a **Pin type** menu. Leave it on **Auto** to follow incoming wires, or select one of the types the node supports. Your choice travels with shared projects. Changing type keeps existing wires; use **Check graph** to find connections that need attention.

## 1 January 2027 · Studio update

### Try it in class

Open **My Game → Event Graph → Event BeginPlay**. Drag the event’s output to an empty part of the graph, search for **Branch** and press Enter. Choose **Check graph**. Select the warning to find the missing Condition input. Connect a Boolean, set a breakpoint and predict what will happen before stepping through the event.

### Build and organise graphs

- Right-click the grid to search for a node at that position. Drag from a pin to see matching connections. Keyboard users can select a pin and choose **Quick add**. Alt-click a pin to disconnect it.
- Use **Find in graph** or Ctrl+F in the graph to locate a placed node. Ctrl+Z undoes an edit and Ctrl+Y redoes it. A new node and its automatic wire count as one edit.
- Zoom with the wheel or the − and + controls, from 50% to 175%. Click the percentage to reset.
- Shift-drag on the grid or Shift-click node headers to select a group. Drag a selected header to move the group. Choose **Comment** to label it. Click the label to edit it or clear it to remove it.
- Double-click a wire to place a reroute point. Drag the point to adjust the path or double-click it to remove it. Each connection supports one bend. Comments and bends travel with shared games.
- Open **Details** and select a node to edit its position and inspect pin types and connection counts. **Swap side** moves the panel between the left and right edges.

### Check and debug

- **Check graph** reviews the open graph for mismatched types, isolated nodes, missing execution inputs and unwired Branch conditions. A clean result still needs a playtest.
- Set **Breakpoint** on an event graph to pause before that event runs. **Step event** runs one queued event including its nodes and function calls. With no events waiting, **Step 50 ms** advances the simulation. **Carry on** resumes play.
- In **Details**, choose live watches for player coordinates, time, room and game-wide variables. Review recent actions while paused. Breakpoints and watch choices stay in the current session.

### Rooms and lessons

- Name, duplicate and resize layouts from 6×6 to 30×24. Shrinking warns about cropped items. The four-room limit remains. Duplicate layout copies tiles; add trigger boxes separately.
- Paint rectangles, fill connected areas, copy individual tiles, zoom the grid and test from an empty tile. Existing 12×8 rooms keep their layout. Use this release to reopen resized games.
- Lecture tools stay off the learner menu. Three quick clicks on **Main menu** reveal lesson plans, search, duration filters and a room design challenge. The shortcut is for convenience; anyone can use it.
- Both [the web app](https://amirulsg.github.io/state-and-pins/) and the [standalone HTML](state-and-pins-one-file.html) include the editor changes. Replace older offline copies before sharing projects with a class.
