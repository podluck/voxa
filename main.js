const { app, BrowserWindow, Tray, Menu, ipcMain, shell, nativeImage, Notification } = require('electron');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs/promises');
const { exec } = require('node:child_process');
const { promisify } = require('node:util');
const execAsync = promisify(exec);

if (process.platform !== 'darwin' || !app.requestSingleInstanceLock()) { app.quit(); return; }

const dataDir = path.join(os.homedir(), '.voxa');
const settingsFile = path.join(dataDir, 'voxa-data.json');
let win, tray, quitting = false;
function show() { if (win) { win.show(); win.focus(); } }
app.on('second-instance', show);
app.on('activate', show);
app.on('before-quit', () => { quitting = true; });

app.whenReady().then(() => {
  win = new BrowserWindow({
    width: 1040, height: 720, minWidth: 380, minHeight: 560, title: 'Voxa',
    webPreferences: { backgroundThrottling: false, preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: false }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.on('close', event => { if (!quitting) { event.preventDefault(); win.hide(); } });
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'tray.png')).resize({ width: 18, height: 18 }));
  tray.setToolTip('Voxa — hold Fn to dictate');
  tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Voxa', click: show }, { role: 'quit' }]));
  require('./mac/main')(win, tray);
  win.loadFile(path.join(__dirname, 'index.html'));
});

ipcMain.handle('data.load', async () => {
  await fs.mkdir(dataDir, { recursive: true, mode: 0o700 });
  try { return await fs.readFile(settingsFile, 'utf8'); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
});
let saving = Promise.resolve();
ipcMain.handle('data.save', (_, json) => {
  // Serialize saves so a slower write cannot replace a newer snapshot.
  const next = saving.then(async () => {
    await fs.writeFile(settingsFile + '.tmp', json, { mode: 0o600 });
    await fs.rename(settingsFile + '.tmp', settingsFile);
  });
  saving = next.catch(() => {});
  return next;
});
ipcMain.handle('data.open', () => shell.openPath(dataDir));
ipcMain.on('dictation.notify', (_, count) => {
  if (Notification.isSupported()) new Notification({ title: 'Voxa', body: 'Pasted ' + count + ' words' }).show();
});

async function groq(endpoint, key, body, timeout, headers = {}) {
  const response = await fetch('https://api.groq.com/openai/v1/' + endpoint, {
    method: 'POST', headers: { Authorization: 'Bearer ' + key, ...headers }, body,
    signal: AbortSignal.timeout(timeout)
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || 'Groq returned HTTP ' + response.status);
  }
  return response;
}
ipcMain.handle('speech.groq', async (_, bytes, key, lang, prompt) => {
  const body = new FormData();
  body.set('file', new Blob([bytes], { type: 'audio/wav' }), 'dictation.wav');
  body.set('model', 'whisper-large-v3-turbo');
  body.set('response_format', 'text');
  if (lang !== 'auto') body.set('language', lang);
  if (prompt) body.set('prompt', prompt);
  return (await (await groq('audio/transcriptions', key, body, 60000)).text()).trim();
});
ipcMain.handle('speech.polish', async (_, key, model, prompt) => {
  const body = JSON.stringify({ model, temperature: 0.2, reasoning_effort: 'low', max_completion_tokens: 2000, messages: [{ role: 'user', content: prompt }] });
  const result = await (await groq('chat/completions', key, body, 25000, { 'Content-Type': 'application/json' })).json();
  const content = result.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty reply from Groq');
  return content.trim();
});
ipcMain.handle('speech.local', async (_, bytes, command) => {
  const recording = path.join(dataDir, 'rec.wav');
  await fs.writeFile(recording, Buffer.from(bytes), { mode: 0o600 });
  const quoted = "'" + recording.replaceAll("'", "'\\''") + "'";
  const configured = command.replace(/"\{file\}"|'\{file\}'|\{file\}/g, () => quoted);
  const { stdout } = await execAsync(configured, { timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
  return stdout.replace(/\[[\d:.\s\->]+\]/g, '').replace(/\s+/g, ' ').trim();
});
