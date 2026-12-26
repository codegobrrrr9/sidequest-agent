---
name: sidequest
description: Shows the user's Claude Code and Antigravity habits (including agents run in Paseo) as a 3D character they level up, with one quest aimed at their biggest waste, and can add the quest's rule to CLAUDE.md and AGENTS.md. Runs locally on their own session logs. Use when the user says sidequest, /sidequest, show my character, my agent character, or my quest.
license: MIT
metadata:
  author: codegobrrrr9
  version: "0.2.0"
  homepage: https://github.com/codegobrrrr9/sidequest-agent
---

# sidequest

## Run

`node <this skill's folder>/bin/sidequest.js` (Node 22+). It reads the logs, writes a report, opens it in the browser and prints the class, level, quest and rule.
Options: `--days 90` for a longer window, `--demo` for made-up data, `--no-open`.
It can take over a minute with a lot of logs: allow 5 minutes before giving up.
In Paseo the report opens on the computer that runs the agent. If the user is on another device, tell them the report's path.

Do not open or read the session logs, the report HTML or the history files. Everything you need is in the printed output.

## Tell the user

1. Their class and level, and the quest with its target, in two or three lines.
2. The rule, on its own in a code block, so they can copy it.
3. Then ask: "Want me to add it to this project's rules, or your user rules for all projects? Or copy it yourself from above."

## Adding the rule

Only after they say yes, run from the project root:

- this project: `node <this skill's folder>/bin/sidequest.js add-rule`
- all projects: `node <this skill's folder>/bin/sidequest.js add-rule --global`

It writes one marked block and replaces its own earlier one. If the user has Antigravity, it covers that too (AGENTS.md, or a global rule file). Report every file it names. If they say no or want to copy it, change nothing.

## Honesty

The stats are habits counted from logs, not a measure of code quality. A cleared quest means the number went down, not that the rule caused it. Tests and checks are recognised by common commands and by script names, and running one counts whether or not it passed.
