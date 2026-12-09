/**
 * Deduplicated, integer-safe Campaign Score Ledger.
 * Ensures every score-producing event is credited at most once,
 * saturates visible campaign score at CAMPAIGN_TARGET (99,999,999),
 * and fires threshold crossing exactly once.
 */

export const CAMPAIGN_TARGET = 99_999_999;

export function createScoreLedger(target = CAMPAIGN_TARGET) {
  return {
    target,
    rawTotal: 0,
    visibleTotal: 0,
    targetReached: false,
    creditedEventIds: new Set(),
    bySource: {
      distance: 0,
      survival: 0,
      coin: 0,
      kill: 0,
      autopass: 0
    },
    recentEvents: []
  };
}

export function creditScoreEvent(ledger, { eventId, source, rawPoints, tick }) {
  if (!eventId || ledger.creditedEventIds.has(eventId)) {
    return { credited: false, delta: 0, crossedTarget: false };
  }

  const pts = Math.max(0, Math.floor(Number(rawPoints) || 0));
  ledger.creditedEventIds.add(eventId);

  if (pts === 0) {
    return { credited: true, delta: 0, crossedTarget: false };
  }

  const prevVisible = ledger.visibleTotal;
  ledger.rawTotal += pts;
  ledger.visibleTotal = Math.min(ledger.target, ledger.rawTotal);
  const actualDelta = ledger.visibleTotal - prevVisible;

  if (source in ledger.bySource) {
    ledger.bySource[source] += pts;
  }

  ledger.recentEvents.push({ eventId, source, rawPoints: pts, delta: actualDelta, tick });
  if (ledger.recentEvents.length > 25) {
    ledger.recentEvents.shift();
  }

  const crossedTarget = !ledger.targetReached && ledger.visibleTotal >= ledger.target;
  if (crossedTarget) {
    ledger.targetReached = true;
  }

  return { credited: true, delta: actualDelta, crossedTarget };
}

export function exportLedger(ledger) {
  return {
    target: ledger.target,
    rawTotal: ledger.rawTotal,
    visibleTotal: ledger.visibleTotal,
    targetReached: ledger.targetReached,
    creditedEventIds: Array.from(ledger.creditedEventIds),
    bySource: { ...ledger.bySource },
    recentEvents: ledger.recentEvents.map((e) => ({ ...e }))
  };
}

export function importLedger(data) {
  const ledger = createScoreLedger(data.target);
  ledger.rawTotal = Number(data.rawTotal) || 0;
  ledger.visibleTotal = Number(data.visibleTotal) || 0;
  ledger.targetReached = Boolean(data.targetReached);
  ledger.creditedEventIds = new Set(Array.isArray(data.creditedEventIds) ? data.creditedEventIds : []);
  ledger.bySource = { ...ledger.bySource, ...(data.bySource || {}) };
  ledger.recentEvents = Array.isArray(data.recentEvents) ? data.recentEvents.map((e) => ({ ...e })) : [];
  return ledger;
}
