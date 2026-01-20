import { ipcMain } from 'electron';
import { IPC_CHANNELS } from '../../shared/constants/ipc-channels';
import { storeService } from '../services/store.service';

export const registerStoreIpc = () => {
  // 값 가져오기
  ipcMain.handle(IPC_CHANNELS.STORE.GET, async (_, key: string) => {
    return storeService.get(key);
  });

  // 값 저장
  ipcMain.handle(IPC_CHANNELS.STORE.SET, async (_, key: string, value: unknown) => {
    storeService.set(key, value);
  });

  // 값 삭제
  ipcMain.handle(IPC_CHANNELS.STORE.DELETE, async (_, key: string) => {
    storeService.delete(key);
  });

  // 전체 초기화
  ipcMain.handle(IPC_CHANNELS.STORE.CLEAR, async () => {
    storeService.clear();
  });

  // 전체 데이터 가져오기
  ipcMain.handle(IPC_CHANNELS.STORE.GET_ALL, async () => {
    return storeService.getAll();
  });
};
