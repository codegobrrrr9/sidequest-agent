// The ONLY data that may leave the report (share card, demo). An allow-list: add a field here on purpose or it is not shared.
export function shareData(model) {
  return {
    cls: model.cls.name,
    level: model.level.level,
    cleared: model.level.cleared,
    stats: model.stats.map(s => ({ name: s.name, value: s.value })),
    sessions: model.totals.sessions,
    turns: model.totals.turns,
    days: model.days,
  };
}
