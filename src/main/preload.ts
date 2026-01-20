import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/constants/ipc-channels';
import type { ElectronAPI } from '../shared/types/ipc.types';

const electronAPI: ElectronAPI = {
  email: {
    send: (data) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.SEND, data),
    sendBulk: (data) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.SEND_BULK, data),
    fetch: (data) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.FETCH, data),
    testConnection: (data) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.TEST_CONNECTION, data),
    startMonitoring: (accountId) => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.START_MONITORING, accountId),
    stopMonitoring: () => ipcRenderer.invoke(IPC_CHANNELS.EMAIL.STOP_MONITORING),
    onProgress: (callback) => {
      const handler = (_: unknown, progress: unknown) => callback(progress as Parameters<typeof callback>[0]);
      ipcRenderer.on(IPC_CHANNELS.EMAIL.SEND_PROGRESS, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.EMAIL.SEND_PROGRESS, handler);
    },
    onNewMail: (callback) => {
      const handler = (_: unknown, mail: unknown) => callback(mail as Parameters<typeof callback>[0]);
      ipcRenderer.on(IPC_CHANNELS.EMAIL.ON_NEW_MAIL, handler);
      return () => ipcRenderer.removeListener(IPC_CHANNELS.EMAIL.ON_NEW_MAIL, handler);
    },
  },
  file: {
    importExcel: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE.IMPORT_EXCEL, options),
    importCsv: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE.IMPORT_CSV, options),
    exportCsv: (data, filename) => ipcRenderer.invoke(IPC_CHANNELS.FILE.EXPORT_CSV, data, filename),
    selectFile: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE.SELECT_FILE, options),
    selectFiles: (options) => ipcRenderer.invoke(IPC_CHANNELS.FILE.SELECT_FILES, options),
  },
  store: {
    get: (key) => ipcRenderer.invoke(IPC_CHANNELS.STORE.GET, key),
    set: (key, value) => ipcRenderer.invoke(IPC_CHANNELS.STORE.SET, key, value),
    delete: (key) => ipcRenderer.invoke(IPC_CHANNELS.STORE.DELETE, key),
    clear: () => ipcRenderer.invoke(IPC_CHANNELS.STORE.CLEAR),
    getSettings: () => ipcRenderer.invoke(IPC_CHANNELS.STORE.GET, 'settings'),
    setSettings: (settings) => ipcRenderer.invoke(IPC_CHANNELS.STORE.SET, 'settings', settings),
  },
  window: {
    minimize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW.MINIMIZE),
    maximize: () => ipcRenderer.send(IPC_CHANNELS.WINDOW.MAXIMIZE),
    close: () => ipcRenderer.send(IPC_CHANNELS.WINDOW.CLOSE),
  },
  dialog: {
    showOpen: (options) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_OPEN, options),
    showSave: (options) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_SAVE, options),
    showMessage: (options) => ipcRenderer.invoke(IPC_CHANNELS.DIALOG.SHOW_MESSAGE, options),
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
