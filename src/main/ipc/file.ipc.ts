import { ipcMain, dialog } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants/ipc-channels';
import { fileService } from '../services/file.service';
import type { FileImportRequest, IpcResponse } from '../../shared/types/ipc.types';

export const registerFileIpc = () => {
  // Excel 파일 가져오기
  ipcMain.handle(
    IPC_CHANNELS.FILE.IMPORT_EXCEL,
    async (_, options?: FileImportRequest): Promise<IpcResponse> => {
      try {
        const result = await dialog.showOpenDialog({
          title: 'Excel 파일 선택',
          filters: [{ name: 'Excel Files', extensions: ['xlsx', 'xls'] }],
          properties: ['openFile'],
        });

        if (result.canceled || result.filePaths.length === 0) {
          return { success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } };
        }

        const data = await fileService.importExcel(result.filePaths[0], options?.encoding);
        return { success: true, data };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'EXCEL_IMPORT_ERROR', message } };
      }
    }
  );

  // CSV 파일 가져오기
  ipcMain.handle(
    IPC_CHANNELS.FILE.IMPORT_CSV,
    async (_, options?: FileImportRequest): Promise<IpcResponse> => {
      try {
        const result = await dialog.showOpenDialog({
          title: 'CSV 파일 선택',
          filters: [{ name: 'CSV Files', extensions: ['csv'] }],
          properties: ['openFile'],
        });

        if (result.canceled || result.filePaths.length === 0) {
          return { success: false, error: { code: 'CANCELED', message: '파일 선택이 취소되었습니다.' } };
        }

        const data = await fileService.importCsv(result.filePaths[0], options?.encoding);
        return { success: true, data };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'CSV_IMPORT_ERROR', message } };
      }
    }
  );

  // CSV 파일 내보내기
  ipcMain.handle(
    IPC_CHANNELS.FILE.EXPORT_CSV,
    async (_, data: Record<string, unknown>[], filename?: string): Promise<IpcResponse> => {
      try {
        const result = await dialog.showSaveDialog({
          title: 'CSV 파일 저장',
          defaultPath: filename || 'export.csv',
          filters: [{ name: 'CSV Files', extensions: ['csv'] }],
        });

        if (result.canceled || !result.filePath) {
          return { success: false, error: { code: 'CANCELED', message: '저장이 취소되었습니다.' } };
        }

        await fileService.exportCsv(data, result.filePath);
        return { success: true, data: result.filePath };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'CSV_EXPORT_ERROR', message } };
      }
    }
  );

  // 파일 선택 (단일)
  ipcMain.handle(
    IPC_CHANNELS.FILE.SELECT_FILE,
    async (_, options?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<IpcResponse> => {
      try {
        const result = await dialog.showOpenDialog({
          title: options?.title || '파일 선택',
          filters: options?.filters || [{ name: 'All Files', extensions: ['*'] }],
          properties: ['openFile'],
        });

        return {
          success: true,
          data: { filePaths: result.filePaths, canceled: result.canceled },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'FILE_SELECT_ERROR', message } };
      }
    }
  );

  // 파일 선택 (다중)
  ipcMain.handle(
    IPC_CHANNELS.FILE.SELECT_FILES,
    async (_, options?: { title?: string; filters?: Array<{ name: string; extensions: string[] }> }): Promise<IpcResponse> => {
      try {
        const result = await dialog.showOpenDialog({
          title: options?.title || '파일 선택',
          filters: options?.filters || [{ name: 'All Files', extensions: ['*'] }],
          properties: ['openFile', 'multiSelections'],
        });

        return {
          success: true,
          data: { filePaths: result.filePaths, canceled: result.canceled },
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'FILES_SELECT_ERROR', message } };
      }
    }
  );
};
