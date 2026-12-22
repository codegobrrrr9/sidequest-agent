---
name: sidequest
description: Shows the user's Claude Code habits as a 3D character they level up, with one quest aimed at their biggest waste, and can add the quest's rule to CLAUDE.md. Runs locally on their own session logs. Use when the user says sidequest, /sidequest, show my character, my agent character, or my quest.
license: MIT
metadata:
  author: codegobrrrr9
  version: "0.1.0"
  homepage: https://github.com/codegobrrrr9/sidequest-agent
---

# sidequest

## Run

`node <this skill's folder>/bin/sidequest.js` (Node 22+). It reads the logs, writes a report, opens it in the browser and prints the class, level, quest and rule.
Options: `--days 90` for a longer window, `--demo` for made-up data, `--no-open`.

Do not open or read the session logs, the report HTML or history.json. Everything you need is in the printed output.

## Tell the user

1. Their class and level, and the quest with its target, in two or three lines.
2. The rule, on its own in a code block, so they can copy it.
3. Then ask: "Want me to add it to this project's CLAUDE.md, or your user CLAUDE.md for all projects? Or copy it yourself from above."

## Adding the rule

Only after they say yes, run from the project root:

- this project: `node <this skill's folder>/bin/sidequest.js add-rule`
- all projects: `node <this skill's folder>/bin/sidequest.js add-rule --global`

It writes one marked block and replaces its own earlier one. Report the file it names. If they say no or want to copy it, change nothing.

## Honesty

The stats are habits counted from logs, not a measure of code quality. A cleared quest means the number went down, not that the rule caused it. Only common test commands are recognised.
