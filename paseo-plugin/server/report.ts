import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

const DAY = 86_400_000;
const LIMIT = 10 * 60_000;
const home = () => process.env.SIDEQUEST_HOME || homedir();
const reportFile = () => join(home(), ".sidequest-agent", "report.html");

// The copy installed as an agent skill. A plugin is not told its own folder, so it cannot use the one beside it.
function tool(): string | null {
  const places = [
    join(homedir(), ".claude", "skills", "sidequest"),
    join(homedir(), ".gemini", "config", "skills", "sidequest"),
  ];
  return places.map((p) => join(p, "bin", "sidequest.js")).find((p) => existsSync(p)) ?? null;
}

let child: ChildProcess | null = null;
let error: string | null = null;

function start() {
  if (child) return;
  error = null;
  const script = tool();
  if (!script) {
    error = "The Sidequest tool was not found. Copy skills/sidequest to ~/.claude/skills/sidequest.";
    return;
  }
  // The daemon's own binary doubles as Node, so this does not depend on what is on PATH.
  const run = spawn(process.execPath, [script, "--no-open"], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
    stdio: ["ignore", "ignore", "pipe"],
    timeout: LIMIT,
  });
  child = run;
  let said = "";
  run.stderr?.on("data", (chunk) => {
    said = (said + String(chunk)).slice(-500);
  });
  const finish = (problem: string | null) => {
    if (child !== run) return;
    child = null;
    error = problem;
    if (problem) console.error(problem);
  };
  run.on("error", (e) => finish(e.message));
  run.on("close", (code) => finish(code === 0 ? null : said.trim() || "Sidequest stopped before it finished."));
}

export async function status({ refresh }: { refresh: boolean }) {
  const at = () => statSync(reportFile(), { throwIfNoEntry: false })?.mtimeMs ?? null;
  const updatedAt = at();
  if (refresh || (!error && (updatedAt === null || Date.now() - updatedAt > DAY))) start();
  return { updatedAt, running: child !== null, error };
}

export async function page() {
  return { html: await readFile(reportFile(), "utf8") };
}

export function stop() {
  child?.kill();
  child = null;
}
