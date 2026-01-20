import { ipcMain, dialog } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants/ipc-channels';
import type { IpcResponse } from '../../shared/types/ipc.types';

export const registerDialogIpc = () => {
  // 파일 열기 다이얼로그
  ipcMain.handle(
    IPC_CHANNELS.DIALOG.SHOW_OPEN,
    async (_, options?: {
      title?: string;
      filters?: Array<{ name: string; extensions: string[] }>;
      properties?: Array<'openFile' | 'openDirectory' | 'multiSelections'>;
    }): Promise<IpcResponse> => {
      try {
        const result = await dialog.showOpenDialog({
          title: options?.title || '파일 선택',
          filters: options?.filters,
          properties: options?.properties || ['openFile'],
        });

        return {
          success: true,
          data: { filePaths: result.filePaths, canceled: result.canceled },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'DIALOG_OPEN_ERROR', message } };
      }
    }
  );

  // 파일 저장 다이얼로그
  ipcMain.handle(
    IPC_CHANNELS.DIALOG.SHOW_SAVE,
    async (_, options?: { title?: string; defaultPath?: string }): Promise<IpcResponse> => {
      try {
        const result = await dialog.showSaveDialog({
          title: options?.title || '파일 저장',
          defaultPath: options?.defaultPath,
        });

        return {
          success: true,
          data: result.canceled ? null : result.filePath,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'DIALOG_SAVE_ERROR', message } };
      }
    }
  );

  // 메시지 다이얼로그
  ipcMain.handle(
    IPC_CHANNELS.DIALOG.SHOW_MESSAGE,
    async (_, options: { type: 'info' | 'warning' | 'error'; title: string; message: string }) => {
      await dialog.showMessageBox({
        type: options.type,
        title: options.title,
        message: options.message,
      });
    }
  );
};
