# Pre-registered checks (written before any run on real logs)

1. **Arithmetic:** on hand-written fixture logs every count, stat and class equals the hand-worked value (`tests/`). Target 100%.
2. **Agreement with the cheapskate meter** on the same real session files: turn counts and raw Read call counts are equal. Differences are investigated and listed.
   (Amended before any run on real logs: repeat reads are deliberately defined differently here. Cheapskate counts every second read of a path;
   this tool counts only overlapping lines of an unchanged file.)
3. **Privacy:** marker strings planted in prompts, commands, file contents, paths and project names appear in neither the share data nor history.json. Pass/fail.
4. **Speed:** wall time of one run over all of this machine's logs, with the file count and size. Target under 60 s.

Not measured: whether quests improve anyone's work; whether stats or classes mean anything beyond their ratios; accuracy on logs from other Claude Code versions or operating systems.
