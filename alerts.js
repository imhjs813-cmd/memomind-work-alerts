// Pure alert-queue logic. No Bridge calls here, so it can be tested with `node --test`.

export const DEMO_ALERTS = Object.freeze([
  { id: 'demo-1', kind: 'APPROVAL', title: 'Price change: Supplier A', detail: 'Part 10001 bracket, +2.4% from Jan. Contract and quote attached.' },
  { id: 'demo-2', kind: 'SHIPMENT', title: 'Shipment ready: Order 7734', detail: '3 pallets packed. Pickup slot 14:00 needs confirmation.' },
  { id: 'demo-3', kind: 'TASK DONE', title: 'Monthly invoice check finished', detail: '12 invoices matched, 1 needs a credit note. Draft saved.' },
  { id: 'demo-4', kind: 'APPROVAL', title: 'Payment request: Supplier B', detail: 'Tooling milestone 2 of 3. Amount matches the PO.' },
]);

export const ACTIONS = Object.freeze({ approve: 'approved', snooze: 'snoozed' });
const MAX_TITLE = 60;
const MAX_DETAIL = 160;
const MAX_LOG = 20;

export function createState(alerts = DEMO_ALERTS) {
  return { alerts: alerts.map((a) => ({ ...a, status: 'open' })), index: 0, log: [] };
}

export function restoreState(saved) {
  if (!saved || !Array.isArray(saved.alerts)) return createState();
  const alerts = saved.alerts.filter(isAlert).map((a) => ({ ...a }));
  if (alerts.length === 0) return createState();
  const index = Number.isInteger(saved.index) ? clampIndex(saved.index, alerts.length) : 0;
  const log = Array.isArray(saved.log) ? saved.log.filter((e) => typeof e === 'string').slice(0, MAX_LOG) : [];
  return { alerts, index, log };
}

function isAlert(a) {
  return a && typeof a.id === 'string' && typeof a.title === 'string' && typeof a.detail === 'string'
    && typeof a.kind === 'string' && ['open', 'approved', 'snoozed'].includes(a.status);
}

function clampIndex(i, n) {
  return n === 0 ? 0 : Math.min(Math.max(i, 0), n - 1);
}

export function openAlerts(state) {
  return state.alerts.filter((a) => a.status === 'open');
}

export function current(state) {
  return state.alerts[state.index] ?? null;
}

// Move to the next open alert after the current one (wraps). Stays put if none are open.
export function next(state) {
  const n = state.alerts.length;
  for (let step = 1; step <= n; step += 1) {
    const i = (state.index + step) % n;
    if (state.alerts[i].status === 'open') return { ...state, index: i };
  }
  return state;
}

export function decide(state, action, now = new Date()) {
  const status = ACTIONS[action];
  const alert = current(state);
  if (!status) throw new RangeError(`Unknown action: ${action}`);
  if (!alert || alert.status !== 'open') return state;
  const alerts = state.alerts.map((a, i) => (i === state.index ? { ...a, status } : a));
  const time = now.toTimeString().slice(0, 5);
  const log = [`${time} ${status.toUpperCase()} - ${alert.title}`, ...state.log].slice(0, MAX_LOG);
  return next({ ...state, alerts, log });
}

export function addAlert(state, { kind, title, detail }, id = `a-${Date.now()}`) {
  const t = String(title ?? '').trim().slice(0, MAX_TITLE);
  const d = String(detail ?? '').trim().slice(0, MAX_DETAIL);
  const k = String(kind ?? 'APPROVAL').trim().toUpperCase().slice(0, 12) || 'APPROVAL';
  if (!t) throw new RangeError('Title is required');
  const alerts = [...state.alerts, { id, kind: k, title: t, detail: d || '-', status: 'open' }];
  const hadOpen = openAlerts(state).length > 0;
  return { ...state, alerts, index: hadOpen ? state.index : alerts.length - 1 };
}

// Three text boxes on the 600x350 glasses display. Texts must be non-empty.
export function glassesView(state) {
  const open = openAlerts(state);
  const alert = current(state);
  if (open.length === 0 || !alert || alert.status !== 'open') {
    return [
      { id: 1, x: 10, y: 8, width: 580, height: 34, border: 0, radius: 0, text: 'WORK ALERTS' },
      { id: 2, x: 10, y: 50, width: 580, height: 230, border: 1, radius: 8, text: 'All clear. No open alerts.' },
      { id: 3, x: 10, y: 296, width: 580, height: 46, border: 0, radius: 0, text: 'New alerts appear here.' },
    ];
  }
  const position = open.indexOf(alert) + 1;
  return [
    { id: 1, x: 10, y: 8, width: 580, height: 34, border: 0, radius: 0, text: `WORK ALERTS   ${position}/${open.length}   ${alert.kind}` },
    { id: 2, x: 10, y: 50, width: 580, height: 230, border: 1, radius: 8, text: `${alert.title}\n\n${alert.detail}` },
    { id: 3, x: 10, y: 296, width: 580, height: 46, border: 0, radius: 0, text: 'CLICK approve   DOUBLE snooze   HOLD next' },
  ];
}
