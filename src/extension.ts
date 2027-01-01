import * as vscode from "vscode";

type GooseState = "idle" | "walking" | "honking" | "eating" | "sleeping";
const FRAMES: Record<GooseState, string[]> = {
  idle: ["🪿 ", " 🪿"],
  walking: ["🪿 ", " 🪿", " 🪿 ", "🪿 "],
  honking: ["🪿❗", "🪿📢", "🪿❗", " 🪿"],
  eating: ["🪿🍞", "🪿🍞", "🪿🥖", " 🪿"],
  sleeping: ["🪿💤", "🪿💤 ", "🪿💤  ", "🪿💤"],
};

const HUNGER_DECAY_PER_SEC = 0.5;
const HAPPINESS_DECAY_PER_SEC = 0.15;
const TRANSIENT_STATE_SECONDS = 3;

let gooseItem: vscode.StatusBarItem;
let animationTimer: ReturnType<typeof setInterval> | undefined;
let tickTimer: ReturnType<typeof setInterval> | undefined;
let frame = 0;

let state: GooseState = "idle";
let hunger = 70;
let happiness = 60;
let name = "Gus";
let idleSeconds = 0;
let transientSeconds = 0;

function chattiness(): number {
  return vscode.workspace
    .getConfiguration("GooseStatus")
    .get<number>("chattiness", 1);
}

function mood(): string {
  if (hunger < 20) return "starving";
  if (hunger < 40) return "hungry";
  if (happiness < 25) return "grumpy";
  if (state === "sleeping") return "asleep";
  if (happiness > 75) return "delighted";
  return "content";
}

function tick() {
  hunger = Math.max(0, hunger - HUNGER_DECAY_PER_SEC);
  happiness = Math.max(0, happiness - HAPPINESS_DECAY_PER_SEC);
  name = vscode.workspace
    .getConfiguration("GooseStatus")
    .get<string>("name", "Gus");

  if (state === "honking" || state === "eating") {
    transientSeconds++;
    if (transientSeconds > TRANSIENT_STATE_SECONDS) setState("idle");
    updateTooltip();
    return;
  }

  if (hunger < 20 && Math.random() < 0.25) {
    setState("honking");
    return;
  }

  idleSeconds++;
  if (state !== "sleeping" && idleSeconds > 30 && Math.random() < 0.1) {
    setState("sleeping");
    return;
  }

  if (state !== "sleeping") {
    const roll = Math.random();
    const chat = chattiness();
    if (roll < 0.02 * chat) setState("honking");
    else if (roll < 0.08) setState("walking");
    else if (roll < 0.16) setState("idle");
  } else {
    if (Math.random() < 0.05) setState("idle");
  }

  updateTooltip();
}

function setState(next: GooseState) {
  if (state === next) return;
  state = next;
  frame = 0;
  transientSeconds = 0;
  if (next !== "sleeping") idleSeconds = 0;
  updateTooltip();
}

function updateTooltip() {
  gooseItem.tooltip =
    `${name} — ${mood()} (${state})\n` +
    `🍞 ${Math.round(hunger)}  ❤️ ${Math.round(happiness)}`;
}

async function handleClick() {
  if (state === "sleeping") {
    setState("idle");
    return;
  }
  idleSeconds = 0;

  const choice = await vscode.window.showQuickPick(
    [
      { label: "🫶 Pet", description: "Cheer the goose up", action: "pet" },
      { label: "🍞 Feed", description: "Fill the goose up", action: "feed" },
      { label: "📢 Honk", description: "Make the goose honk", action: "honk" },
      { label: "📊 Stats", description: "Show current stats", action: "stats" },
      { label: "✏️ Rename", description: "Change the goose name", action: "rename" },
      { label: "🔄 Reset", description: "Reset all stats", action: "reset" },
    ],
    { placeHolder: `What do you want to do with ${name}?` }
  );
  
}

function recordInteraction() {
  lastInteraction = Date.now();
  idleSeconds = 0;
  if (state === "sleeping") setState("idle");
}

export function activate(context: vscode.ExtensionContext) {
  gooseItem = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100,
  );
  gooseItem.command = "statusBarGoose.click";
  gooseItem.text = FRAMES.idle[0];
  gooseItem.show();
  updateTooltip();

  animationTimer = setInterval(() => {
    const frames = FRAMES[state];
    gooseItem.text = frames[frame++ % frames.length];
  }, 350);
  tickTimer = setInterval(tick, 1000);

  context.subscriptions.push(
    gooseItem,
    {
      dispose: () => {
        if (animationTimer) clearInterval(animationTimer);
      },
    },
    {
      dispose: () => {
        if (tickTimer) clearInterval(tickTimer);
      },
    },
    vscode.commands.registerCommand("statusBarGoose.click", () => {
      recordInteraction();
      setState("honking");
      vscode.window.showInformationMessage(`${name}: HONK! 🪿`);
    }),
    vscode.commands.registerCommand("statusBarGoose.reset", () => {
      hunger = 70;
      happiness = 60;
      idleSeconds = 0;
      setState("idle");
      vscode.window.showInformationMessage(`${name} is refreshed.`);
    }),
  );
}

export function deactivate() {
  if (animationTimer) clearInterval(animationTimer);
  if (tickTimer) clearInterval(tickTimer);
}
