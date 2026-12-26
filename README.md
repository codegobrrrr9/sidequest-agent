# Sidequest

**Your Claude Code habits, as a 3D character you level up.**

![Sidequest: a Sniper character standing on a grass base beside its quest, stats and quest log](docs/screenshot.webp)

Sidequest reads the session logs Claude Code already keeps on your computer, turns your habits into a character, and gives you one quest aimed at your biggest waste. Paste the quest's rule into `CLAUDE.md`, run it again a week later, and see whether the number moved.

Nothing is uploaded. It has no server, no account, no dependencies and no network code.

## Run it

Needs Node 22 or newer, and a browser with WebGL2 for the 3D character.

```
npx --allow-git=all github:codegobrrrr9/sidequest-agent
```

The `--allow-git=all` flag is needed on npm 12, which blocks installs straight from GitHub by default.

It writes one HTML file to `~/.sidequest-agent/report.html` and opens it. To try it with made-up data first, add `--demo`.

Options: `--days 90` (default 30), `--no-open`, `--json`, `--out file.html`.

## Run it from your agent

In Claude Code:

```
/plugin marketplace add codegobrrrr9/sidequest-agent
/plugin install sidequest@sidequest
```

Or copy the folder `skills/sidequest/` to `~/.claude/skills/sidequest/`. Then type `/sidequest`. The agent tells you your class and quest, and offers to add the quest's rule to your `CLAUDE.md`. It only does so if you say yes.

## With Paseo

Sidequest also reads agents run in [Paseo](https://paseo.sh):

- Claude agents and Antigravity agents are both counted, with the same rules.
- Prompts one Paseo agent sends another are not counted as your messages.
- The quest's rule goes into `CLAUDE.md`, and into `AGENTS.md` if you use Antigravity.

Copy `skills/sidequest/` to `~/.claude/skills/` and `~/.gemini/config/skills/`, then type `/sidequest` in an agent.

## Version 0.1

Version 0.2 scores differently. To keep the old scoring, run the tagged version:

```
npx --allow-git=all github:codegobrrrr9/sidequest-agent#v0.1.0
```

Each version keeps its own quest history. 0.2 copies your 0.1 levels and quest log the first time it runs and never changes the 0.1 file. After that the two do not sync.

## What you get

- **A character** that idles, blinks, watches your cursor and jumps when you tap it. Drag to turn it, or switch the slow spin off.
- **Five stats** from 0 to 100: Focus, Economy, Precision, Rigor and Delegation. Every formula is printed in the report.
- **One quest at a time**, lasting a week.
- **A share card** (PNG) with your class, level, stats and counts. No prompts, code, file names or project names.

## Stats

- Focus is the share of file opens, by the Read tool or `cat`, `sed -n`, `head` and `tail`, that were not wasted.
- Precision leaves out failing tests, searches with no match and things you declined.
- Rigor looks only at sessions that changed code, and the check must come after the last change.
- Economy is 100 minus the share of all context sent that was past 150K in a chat, minus the share that was long command outputs (estimated).
- Delegation is the share of your sessions of 50 or more turns that handed work to another agent: a subagent, a Paseo agent, or one started from the shell (`paseo run`, `claude -p`, `agy -p`). Sessions another Paseo agent started are left out.

## Classes

| Class | How you get it (first match wins) |
|---|---|
| Apprentice | Fewer than 50 turns logged |
| Night Owl | 40% or more of your messages sent between 10 pm and 5 am |
| Risk Taker | Three or more sessions that changed code, and 20% or fewer of them checked it afterwards |
| Sniper | Focus and Precision both 75 or higher |
| Guardian | 70% or more of sessions that changed code checked it afterwards |
| Commander | Delegation 60 or higher |
| Hoarder | Focus or Economy under 40 |
| Adventurer | None of the above |

## Quests

Stop re-reading unchanged files. Read ranges instead of long files. Trim long command output. Edit instead of rewriting. Start a fresh session past 150K context.

To keep it fair:

- Quests compare a rate, so a quiet week is not progress.
- You get the quest for the habit that takes up most of the context your agents send.
- The target is 30% to 50% below where you started: further below the more your last four weeks went up and down. How often a quest is cleared by luck is not measured here.
- The number so far stays hidden until a quarter of your normal week's turns are in. With less than half a week's turns the result is "not enough data", not a win.
- Levels come from cleared quests and the days you check in, never from tokens used.
- A cleared quest means the number went down. It does not prove the rule caused it.

## Privacy

- The report is built and stays on your machine. It can show a few file names so the quest is useful.
- `~/.sidequest-agent/history-v2.json` holds quest numbers and check-in dates only.
- The terminal output, which is all an agent sees, has your class, level, quest, rule and the report's location.

Tests plant marker strings in fake logs and fail if they reach the share data, the history or the terminal output.

## Limits

- Claude Code and Antigravity (`~/.gemini/antigravity-cli`) only. Other agents Paseo can run are not counted.
- Tests and checks are recognised by common commands (`npm test`, `pytest`, `python -m unittest`, `node --test`, `tsc`, `cargo test` and similar) and by script names with test, check or verify in them (`check.sh`, `healthcheck.py`). If you test another way, Rigor will be too low and you may be called a Risk Taker unfairly. It counts that a check ran, not that it passed.
- Focus notices most files changed by a shell command, but not all of them. The "Read it once" quest does not, so reading such a file again counts there as a repeat.
- Claude Code removes old logs over time, so only what is still on disk is counted.
- The plugin install commands above have not been tried end to end yet.
- **Not measured:** whether the quests improve anyone's work, or whether the classes mean anything beyond the ratios behind them.

## Checked

On one Windows machine ([benchmarks/results.md](benchmarks/results.md)): turn and file-read counts matched a separate transcript meter on all 264 log files, and a run over about 1.7 GB of logs took 11.7 seconds (one run).

```
npm test
```

Built by [Neil](https://x.com/neil_xbt). MIT license.
