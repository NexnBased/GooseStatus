# Status Bar Goose

His name is Gus.

A goose that lives in your status bar while you work.

It wanders, honks, sleeps, gets hungry, and quietly judges you. Click it to feed, pet, or rename it.

![Demo](./screenshot.png)

## Features

- Animated goose in the status bar with five moods: idle, walking, honking, eating, sleeping
- Hunger and happiness decay over time, including while VS Code was closed
- Click the goose to open an interaction menu
- Falls asleep after a while of inactivity and wakes when you click it
- Stats persist between sessions
- Configurable name, chattiness, and visibility

## Installation

This extension is distributed as a `.vsix` file.

1: Build it

```bash
npm install
npm run compile
vsce package
```

2: In VS Code, open **Extensions**, click the `…` menu in the top-right, and choose **Install from VSIX…**
3: Select the generated `status-bar-goose-0.0.1.vsix`

## Usage

Click the goose in the status bar to open the menu. Hover it to see its current mood and stats.

| Action    | What it does             |
| --------- | ------------------------ |
| 🫶 Pet    | Raises happiness         |
| 🍞 Feed   | Fills the goose up       |
| 📢 Honk   | Makes it honk            |
| 📊 Stats  | Shows current stats      |
| ✏️ Rename | Changes the goose's name |
| 🔄 Reset  | Restores default stats   |

If the goose is asleep, clicking it wakes it without opening the menu.

## Settings

| Setting                  | Default | Description                      |
| ------------------------ | ------- | -------------------------------- |
| `GooseStatus.name`       | `Gus`   | The goose's name                 |
| `GooseStatus.enabled`    | `true`  | Show the goose in the status bar |
| `GooseStatus.chattiness` | `1`     | How often the goose honks (0–3)  |

## Commands

- `Status Bar Goose: Interact` — open the interaction menu
- `Status Bar Goose: Reset` — reset all stats
