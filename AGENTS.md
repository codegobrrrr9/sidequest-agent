# sidequest-agent

## Installing for a user
Claude Code: `/plugin marketplace add codegobrrrr9/sidequest-agent` then `/plugin install sidequest@sidequest`. Without plugins, copy the whole folder `skills/sidequest/` to `~/.claude/skills/sidequest/`. Then say: "sidequest installed. Type /sidequest to meet your character."

# Engineering rules

## What this is
Reads Claude Code and Antigravity session logs (and Paseo's agent records, only to see which sessions another agent started) on your machine, turns the habits into a character, sets one quest at a time and checks it later. Output is one self-contained HTML file.

## Rules
1. Nothing leaves the machine. No network code anywhere; the page has a CSP that blocks every request (`tests/repo.test.js`).
2. Anything shareable (the card, the demo, the history file) is built from an allow-list: class, level, stats, counts. Never prompts, code, paths, project names or commands (`tests/privacy.test.js`).
3. File names appear only in the local report, and the report says so.
4. Quests compare rates, never totals. Too few turns is "not enough data", never cleared or missed.
5. Levels come from quests cleared and check-in days, never from tokens used.
6. A cleared quest means the number went down. Never claim the rule caused it.
7. No dollar figures.
8. Every stat prints its formula in the report.
9. Zero dependencies, Node >= 22, plain ES modules, no PHP.
10. README claims are backed by a test or `benchmarks/`, or labelled "not measured".
