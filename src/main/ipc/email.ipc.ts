import { ipcMain, BrowserWindow } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants/ipc-channels';
import { emailService } from '../services/email.service';
import type {
  EmailSendRequest,
  BulkEmailSendRequest,
  EmailFetchRequest,
  TestConnectionRequest,
  IpcResponse,
} from '../../shared/types/ipc.types';

export const registerEmailIpc = (mainWindow: BrowserWindow) => {
  // 단일 이메일 발송
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.SEND,
    async (_, data: EmailSendRequest): Promise<IpcResponse> => {
      try {
        const result = await emailService.sendEmail(data);
        return { success: true, data: result };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'EMAIL_SEND_ERROR', message } };
      }
    }
  );

  // 대량 이메일 발송
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.SEND_BULK,
    async (_, data: BulkEmailSendRequest): Promise<IpcResponse> => {
      try {
        const result = await emailService.sendBulkEmails(
          data,
          (progress) => {
            mainWindow.webContents.send(IPC_CHANNELS.EMAIL.SEND_PROGRESS, progress);
          }
        );
        return { success: true, data: result };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'BULK_EMAIL_SEND_ERROR', message } };
      }
    }
  );

  // 이메일 수신
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.FETCH,
    async (_, data: EmailFetchRequest): Promise<IpcResponse> => {
      try {
        const result = await emailService.fetchEmails(data);
        return { success: true, data: result };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'EMAIL_FETCH_ERROR', message } };
      }
    }
  );

  // 연결 테스트
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.TEST_CONNECTION,
    async (_, data: TestConnectionRequest): Promise<IpcResponse> => {
      try {
        const connected = await emailService.testConnection(data.accountId, data.type);
        return { success: true, data: { connected } };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'CONNECTION_TEST_ERROR', message } };
      }
    }
  );

  // 모니터링 시작
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.START_MONITORING,
    async (_, accountId: string): Promise<IpcResponse> => {
      try {
        await emailService.startMonitoring(accountId, (mail) => {
          mainWindow.webContents.send(IPC_CHANNELS.EMAIL.ON_NEW_MAIL, mail);
        });
        return { success: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'MONITORING_START_ERROR', message } };
      }
    }
  );

  // 모니터링 중지
  ipcMain.handle(
    IPC_CHANNELS.EMAIL.STOP_MONITORING,
    async (): Promise<IpcResponse> => {
      try {
        emailService.stopMonitoring();
        return { success: true };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return { success: false, error: { code: 'MONITORING_STOP_ERROR', message } };
      }
    }
  );
};
