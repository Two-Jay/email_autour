import { BrowserWindow } from 'electron';
import { registerEmailIpc } from './email.ipc';
import { registerFileIpc } from './file.ipc';
import { registerStoreIpc } from './store.ipc';
import { registerWindowIpc } from './window.ipc';
import { registerDialogIpc } from './dialog.ipc';

export const registerAllIpcHandlers = (mainWindow: BrowserWindow) => {
  registerEmailIpc(mainWindow);
  registerFileIpc();
  registerStoreIpc();
  registerWindowIpc(mainWindow);
  registerDialogIpc();
};
