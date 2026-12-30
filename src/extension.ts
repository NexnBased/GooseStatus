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

let gooseItem: vscode.StatusBarItem;
let animationTimer: ReturnType<typeof setInterval> | undefined;
let tickTimer: ReturnType<typeof setInterval> | undefined;
let frame = 0;

let state: GooseState = "idle";
let hunger = 70;
let happiness = 60;
let name = "Gus";
let idleSeconds = 0;
let lastInteraction = Date.now();

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function chattiness(): number {
  return vscode.workspace
    .getConfiguration("GooseStatus")
    .get<number>("chattiness", 1);
}

function tick() {
  hunger = Math.max(0, hunger - HUNGER_DECAY_PER_SEC);
  happiness = Math.max(0, happiness - HAPPINESS_DECAY_PER_SEC);

  name = vscode.workspace
    .getConfiguration("GooseStatus")
    .get<string>("name", "Gus");

  if (state === "honking" || state === "eating") {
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
  if (next !== "sleeping") idleSeconds = 0;
  updateTooltip();
}

function updateTooltip() {
  const mood =
    hunger < 20
      ? "starving"
      : hunger < 40
        ? "hungry"
        : happiness < 25
          ? "grumpy"
          : state === "sleeping"
            ? "asleep"
            : happiness > 75
              ? "delighted"
              : "content";
  gooseItem.tooltip =
    `${name} — ${mood} (${state})\n` +
    `🍞 ${Math.round(hunger)}  ❤️ ${Math.round(happiness)}`;
}

function recordInteraction() {
  lastInteraction = Date.now();
  idleSeconds = 0;
  if (state==="sleeping") setState('idle');
}

export function activate(context: vscode.ExtensionContext) {
  gooseItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  gooseItem.command = 'statusBarGoose.click';
  gooseItem.text = FRAMES.idle[0];
  gooseItem.show();
  updateTooltip()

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
      }
    },
    {
      dispose: () => {
        if (tickTimer) clearInterval(tickTimer);
      }
    },
    vscode.commands.registerCommand('statusBarGoose.click', () => {
      recordInteraction();
      setState('honking');
      vscode.window.showInformationMessage(`${name}: HONK! 🪿`);
    }),
    vscode.commands.registerCommand('statusBarGoose.reset', () => {
      hunger = 70;
      happiness = 60;
      idleSeconds = 0;
      setState('idle');
      vscode.window.showInformationMessage(`${name} is refreshed.`)
    })
  )
}

export function deactivate() {
  if (animationTimer) clearInterval(animationTimer);
  if (tickTimer) clearInterval(tickTimer)
}