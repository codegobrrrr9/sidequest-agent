# First run on real logs (one Windows machine, 2026-12-22)

| Check (see PREREGISTRATION.md) | Result |
|---|---|
| 2. Agreement with cheapskate, file by file | 264 files: 25,596 turns in both, 0 files differ in turns or Read calls |
| 4. Speed | 11.7 s for about 1.7 GB of logs (single run). Target under 60 s |

The report counts 22,598 turns, fewer than the per-file sum, because requests repeated across files are counted once.
