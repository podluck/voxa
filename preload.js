const { contextBridge, ipcRenderer } = require('electron');
const FnGesture = require('./mac/fn-gesture');
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('voxa', {
  load: () => invoke('data.load'),
  save: json => invoke('data.save', json),
  openFolder: () => invoke('data.open'),
  notify: words => ipcRenderer.send('dictation.notify', words),
  transcribe: (audio, key, lang, hint) => invoke('speech.groq', audio, key, lang, hint),
  transcribeLocal: (audio, command) => invoke('speech.local', audio, command),
  polish: (key, model, prompt) => invoke('speech.polish', key, model, prompt),
  access: () => invoke('mac.access'),
  allow: permission => invoke('mac.allow', permission),
  paste: (text, enter) => invoke('mac.paste', text, enter),
  selection: () => invoke('mac.selection'),
  setState: phase => ipcRenderer.send('mac.state', phase),
  listen: (handsFree, onGesture, onRefresh) => {
    const gesture = new FnGesture();
    ipcRenderer.on('mac.fn', (_, edge) => {
      if (edge === 'refresh') return onRefresh();
      const action = gesture.edge(edge, performance.now(), handsFree());
      if (action) onGesture(action);
    });
    return () => gesture.reset();
  }
});
