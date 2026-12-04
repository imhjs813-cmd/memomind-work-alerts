import { createGMPlugin } from './vendor/gm-plugin-web-sdk.esm.js';
import { createState, restoreState, decide, next, addAlert, glassesView, openAlerts } from './alerts.js';

const gm = createGMPlugin();
const STORAGE_KEY = 'io.github.imhjs813.work-alerts.state';
const $ = (id) => document.getElementById(id);
const status = $('status');
const controls = ['approve', 'snooze', 'next', 'add', 'reset'].map($);

let state = createState();
let ready = false;
let closed = false;
let deviceConnected = true;
let pageCreated = false;
let drawing = Promise.resolve();

function showError(prefix, error) {
  status.textContent = `${prefix}: ${error?.code || 'ERROR'} ${error?.message || String(error)}`;
}

function renderPhone() {
  const open = openAlerts(state);
  $('open-count').textContent = `(${open.length} open)`;
  const queue = $('queue');
  queue.replaceChildren(...state.alerts.map((a, i) => {
    const li = document.createElement('li');
    li.className = `${a.status}${i === state.index && a.status === 'open' ? ' current' : ''}`;
    li.textContent = `[${a.kind}] ${a.title} - ${a.status}`;
    return li;
  }));
  $('log').replaceChildren(...state.log.map((line) => {
    const li = document.createElement('li');
    li.textContent = line;
    return li;
  }));
  for (const b of controls) b.disabled = !ready || closed;
  const none = open.length === 0;
  $('approve').disabled ||= none;
  $('snooze').disabled ||= none;
  $('next').disabled ||= none;
}

// Serialize glasses updates so text boxes never interleave between two states.
function renderGlasses() {
  drawing = drawing.then(async () => {
    if (!ready || closed || !deviceConnected) return;
    try {
      if (!pageCreated) {
        await gm.display.createPage();
        pageCreated = true;
      }
      for (const box of glassesView(state)) await gm.display.updateText(box);
    } catch (error) {
      pageCreated = false;
      if (error?.code === 'DEVICE_DISCONNECTED') deviceConnected = false;
      showError('Glasses update failed', error);
    }
  });
  return drawing;
}

async function commit(nextState) {
  state = nextState;
  renderPhone();
  try {
    await gm.storage.set(STORAGE_KEY, state);
  } catch (error) {
    showError('Saving failed', error);
  }
  await renderGlasses();
}

const actions = {
  approve: () => commit(decide(state, 'approve')),
  snooze: () => commit(decide(state, 'snooze')),
  next: () => commit(next(state)),
};

$('approve').addEventListener('click', actions.approve);
$('snooze').addEventListener('click', actions.snooze);
$('next').addEventListener('click', actions.next);
$('reset').addEventListener('click', () => commit(createState()));
$('add-form').addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const added = addAlert(state, { kind: $('kind').value, title: $('title').value, detail: $('detail').value });
    $('title').value = '';
    $('detail').value = '';
    void commit(added);
  } catch (error) {
    showError('Cannot add', error);
  }
});

async function subscribeDevice() {
  gm.device.onButton((event) => {
    if (event.action === 'single') void actions.approve();
    else if (event.action === 'double') void actions.snooze();
    else if (event.action === 'long') void actions.next();
  });
  gm.device.onConnection((event) => {
    deviceConnected = event.connected;
    pageCreated = false;
    status.textContent = event.connected ? 'Glasses connected.' : 'Glasses disconnected. Phone controls still work.';
    if (event.connected) void renderGlasses();
  });
  try {
    await gm.device.subscribeEvents(['button', 'connection']);
  } catch (error) {
    showError('Glasses buttons unavailable (phone buttons still work)', error);
  }
}

async function start() {
  renderPhone();
  try {
    await gm.ready();
    await gm.runtime.getCapabilities();
    const saved = await gm.storage.get(STORAGE_KEY);
    state = restoreState(saved?.value);
    ready = true;
    status.textContent = 'Connected. Alerts are on the glasses.';
    renderPhone();
    await subscribeDevice();
    await renderGlasses();
  } catch (error) {
    showError('Host not ready - check the host and permissions, then reload', error);
  }
}

window.addEventListener('pagehide', () => {
  closed = true;
  renderPhone();
  gm.close();
});
void start();
