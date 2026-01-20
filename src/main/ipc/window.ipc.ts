import { ipcMain, BrowserWindow } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants/ipc-channels';

export const registerWindowIpc = (mainWindow: BrowserWindow) => {
  // 최소화
  ipcMain.on(IPC_CHANNELS.WINDOW.MINIMIZE, () => {
    mainWindow.minimize();
  });

  // 최대화/복원
  ipcMain.on(IPC_CHANNELS.WINDOW.MAXIMIZE, () => {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  });

  // 닫기
  ipcMain.on(IPC_CHANNELS.WINDOW.CLOSE, () => {
    mainWindow.close();
  });
};
