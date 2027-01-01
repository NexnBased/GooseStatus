import * as vscode from "vscode";

type State = "idle" | "eating" | "walking" | "honking" | "sleeping";
const frames: Record<State, string[]> = {
  idle: ["🪿 ", " 🪿"],
  eating: ["🪿🍞", "🪿🍞", "🪿🥖", " 🪿"],
  walking: ["🪿 ", " 🪿", " 🪿 ", "🪿 "],
  honking: ["🪿❗", "🪿📢", "🪿❗", " 🪿"],
  sleeping: ["🪿💤", "🪿💤 ", "🪿💤  ", "🪿💤"],
};

let item: vscode.StatusBarItem;
let context: vscode.ExtensionContext;
let saveTimer: ReturnType<typeof setInterval> | undefined;
let tickTimer: ReturnType<typeof setInterval> | undefined;
let animationTimer: ReturnType<typeof setInterval> | undefined;

let frame = 0;
let hunger = 70;
let idleFor = 0;
let name = "Gus";
let transient = 0;
let happiness = 60;
let state: State = "idle";

function cfg() {
  return vscode.workspace.getConfiguration("GooseStatus");
}

function mood() {
  if (hunger < 20) return "starving";
  if (hunger < 40) return "hungry";
  if (happiness < 25) return "grumpy";
  if (state === "sleeping") return "asleep";
  if (happiness > 75) return "delighted";

  return "content";
}

function refreshTooltip() {
  item.tooltip = `${name} — ${mood()} (${state})\n🍞 ${Math.round(hunger)}  ❤️ ${Math.round(happiness)}`;
}

function setState(next: State) {
  if (state === next) return;
  state = next;
  frame = 0;
  transient = 0;
  if (next !== "sleeping") idleFor = 0;

  refreshTooltip();
}

function save() {
  return context.globalState.update("goose", {
    hunger,
    happiness,
    savedAt: Date.now(),
  });
}

function tick() {
  hunger = Math.max(0, hunger - 0.5);
  happiness = Math.max(0, happiness - 0.15);
  name = cfg().get<string>("name", "Gus");

  if (state === "eating" || state === "honking") {
    transient++;
    if (transient > 3) setState("idle");

    refreshTooltip();
    return;
  }

  if (hunger < 20 && Math.random() < 0.25) {
    setState("honking");
    return;
  }

  idleFor++;
  if (state !== "sleeping" && idleFor > 30 && Math.random() < 0.1) {
    setState("sleeping");
    return;
  }

  if (state !== "sleeping") {
    const roll = Math.random();
    const chat = cfg().get<number>("chattiness", 1);
    if (roll < 0.02 * chat) setState("honking");
    else if (roll < 0.08) setState("walking");
    else if (roll < 0.16) setState("idle");
  } else if (Math.random() < 0.05) {
    setState("idle");
  }

  refreshTooltip();
}

async function interact() {
  if (state === "sleeping") {
    setState("idle");
    return;
  }

  idleFor = 0;
  const pick = await vscode.window.showQuickPick(
    [
      { label: "🫶 Pet", action: "pet" },
      { label: "🍞 Feed", action: "feed" },
      { label: "📢 Honk", action: "honk" },
      { label: "📊 Stats", action: "stats" },
      { label: "✏️ Rename", action: "rename" },
      { label: "🔄 Reset", action: "reset" },
    ],
    { placeHolder: `What do you want to do with ${name}?` },
  );
  if (!pick) return;

  switch (pick.action) {
    case "pet":
      happiness = Math.min(100, happiness + 10);
      setState("idle");
      break;
    case "feed":
      hunger = 100;
      setState("eating");
      break;
    case "honk":
      setState("honking");
      break;
    case "stats":
      vscode.window.showInformationMessage(
        `${name} — ${mood()} (${state}) · 🍞 ${Math.round(hunger)}  ❤️ ${Math.round(happiness)}`,
      );
      break;
    case "rename": {
      const next = await vscode.window.showInputBox({
        prompt: "What should we call the goose?",
        value: name,
      });
      if (next && next.trim()) {
        name = next.trim();
        await cfg().update("name", name, vscode.ConfigurationTarget.Global);
        refreshTooltip();
      }
      break;
    }
    case "reset":
      hunger = 70;
      happiness = 60;
      idleFor = 0;
      setState("idle");
      save();
      break;
  }
}

function toggle(show: boolean) {
  if (show) item.show();
  else item.hide();
}

export async function activate(ctx: vscode.ExtensionContext) {
  context = ctx;
  name = cfg().get<string>("name", "Gus");

  const saved = ctx.globalState.get<{
    hunger: number;
    happiness: number;
    savedAt: number;
  }>("goose");

  if (saved) {
    const offline = Math.max(0, (Date.now() - saved.savedAt) / 1000);
    hunger = Math.max(0, saved.hunger - offline * 0.5);
    happiness = Math.max(0, saved.happiness - offline * 0.15);
  }

  item = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100,
  );
  item.command = "statusBarGoose.click";
  item.text = frames.idle[0];

  refreshTooltip();
  toggle(cfg().get<boolean>("enabled", true));

  animationTimer = setInterval(() => {
    const list = frames[state];
    item.text = list[frame++ % list.length];
  }, 350);
  tickTimer = setInterval(tick, 1000);
  saveTimer = setInterval(tick, 10000);

  ctx.subscriptions.push(
    item,
    vscode.commands.registerCommand("statusBarGoose.click", interact),
    vscode.commands.registerCommand("statusBarGoose.reset", () => {
      hunger = 70;
      happiness = 60;
      idleFor = 0;
      setState("idle");
      save();
      vscode.window.showInformationMessage(`${name} is refreshed.`);
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("GooseStatus.name")) {
        toggle(cfg().get<boolean>("enabled", true));
      }
      if (e.affectsConfiguration("GooseStatus.name")) {
        name = cfg().get<string>("name", "Gus");
        refreshTooltip();
      }
    }),
  );
}

export async function deactivate() {
  if (tickTimer) clearInterval(tickTimer);
  if (saveTimer) clearInterval(saveTimer);
  if (animationTimer) clearInterval(animationTimer);

  if (context) await save();
}
