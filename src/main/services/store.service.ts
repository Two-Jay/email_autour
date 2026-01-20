import Store from 'electron-store';
import { safeStorage } from 'electron';
import { DEFAULT_SETTINGS } from '../../shared/types/settings.types';
import type { AppSettings, AccountSettings } from '../../shared/types/settings.types';

interface StoreSchema {
  settings: AppSettings;
  templates: unknown[];
  recipients: unknown[];
  history: unknown[];
  [key: string]: unknown;
}

class StoreService {
  private store: Store<StoreSchema>;

  constructor() {
    this.store = new Store<StoreSchema>({
      name: 'email-autour-data',
      defaults: {
        settings: DEFAULT_SETTINGS,
        templates: [],
        recipients: [],
        history: [],
      },
    });
  }

  get<T = unknown>(key: string): T | undefined {
    return this.store.get(key) as T | undefined;
  }

  set<T = unknown>(key: string, value: T): void {
    this.store.set(key, value);
  }

  delete(key: string): void {
    this.store.delete(key as keyof StoreSchema);
  }

  clear(): void {
    this.store.clear();
  }

  getAll(): StoreSchema {
    return this.store.store;
  }

  // 설정 관련 헬퍼 메서드
  getSettings(): AppSettings {
    return this.store.get('settings', DEFAULT_SETTINGS);
  }

  updateSettings(settings: Partial<AppSettings>): void {
    const current = this.getSettings();
    this.store.set('settings', { ...current, ...settings });
  }

  // 계정 관련 헬퍼 메서드
  getAccounts(): AccountSettings[] {
    const settings = this.getSettings();
    return settings.accounts;
  }

  getAccountById(id: string): AccountSettings | undefined {
    const accounts = this.getAccounts();
    return accounts.find(acc => acc.id === id);
  }

  getDefaultAccount(): AccountSettings | undefined {
    const accounts = this.getAccounts();
    return accounts.find(acc => acc.isDefault) || accounts[0];
  }

  // 비밀번호 암호화/복호화
  encryptPassword(password: string): string {
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.encryptString(password).toString('base64');
    }
    // 암호화가 불가능한 경우 (개발 환경 등) base64 인코딩만 수행
    return Buffer.from(password).toString('base64');
  }

  decryptPassword(encrypted: string): string {
    if (safeStorage.isEncryptionAvailable()) {
      try {
        return safeStorage.decryptString(Buffer.from(encrypted, 'base64'));
      } catch {
        // 암호화되지 않은 레거시 데이터 처리
        return Buffer.from(encrypted, 'base64').toString('utf-8');
      }
    }
    return Buffer.from(encrypted, 'base64').toString('utf-8');
  }
}

export const storeService = new StoreService();
