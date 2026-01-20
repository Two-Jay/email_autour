import { useCallback } from 'react';
import { api } from '@/lib/api';

export const useStore = () => {
  const get = useCallback(async <T>(key: string): Promise<T | undefined> => {
    return api.store.get<T>(key);
  }, []);

  const set = useCallback(async <T>(key: string, value: T): Promise<void> => {
    await api.store.set(key, value);
  }, []);

  const remove = useCallback(async (key: string): Promise<void> => {
    await api.store.delete(key);
  }, []);

  const clear = useCallback(async (): Promise<void> => {
    await api.store.clear();
  }, []);

  return {
    get,
    set,
    remove,
    clear,
  };
};
