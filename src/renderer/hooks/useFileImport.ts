import { useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { useToast } from './useToast';
import { useSettingsStore } from '@/stores';

interface ImportResult {
  data: Record<string, string>[];
  columns: string[];
  rowCount: number;
}

export const useFileImport = () => {
  const [isImporting, setIsImporting] = useState(false);
  const [importedData, setImportedData] = useState<ImportResult | null>(null);
  const { settings } = useSettingsStore();
  const { success, error: showError } = useToast();

  const importExcel = useCallback(async () => {
    setIsImporting(true);
    try {
      const response = await api.file.importExcel({
        encoding: settings.data.defaultEncoding,
      });

      if (response.success && response.data) {
        setImportedData(response.data);
        success(`${response.data.rowCount}개의 행을 불러왔습니다.`);
        return response.data;
      } else if (response.error?.code !== 'CANCELED') {
        showError(response.error?.message || '파일을 불러오는 데 실패했습니다.');
      }
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showError(message);
      return null;
    } finally {
      setIsImporting(false);
    }
  }, [settings.data.defaultEncoding, success, showError]);

  const importCsv = useCallback(async () => {
    setIsImporting(true);
    try {
      const response = await api.file.importCsv({
        encoding: settings.data.defaultEncoding,
      });

      if (response.success && response.data) {
        setImportedData(response.data);
        success(`${response.data.rowCount}개의 행을 불러왔습니다.`);
        return response.data;
      } else if (response.error?.code !== 'CANCELED') {
        showError(response.error?.message || '파일을 불러오는 데 실패했습니다.');
      }
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      showError(message);
      return null;
    } finally {
      setIsImporting(false);
    }
  }, [settings.data.defaultEncoding, success, showError]);

  const exportCsv = useCallback(
    async (data: Record<string, unknown>[], filename?: string) => {
      try {
        const response = await api.file.exportCsv(data, filename);

        if (response.success) {
          success('파일이 저장되었습니다.');
          return response.data;
        } else if (response.error?.code !== 'CANCELED') {
          showError(response.error?.message || '파일 저장에 실패했습니다.');
        }
        return null;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        showError(message);
        return null;
      }
    },
    [success, showError]
  );

  const clearImportedData = useCallback(() => {
    setImportedData(null);
  }, []);

  return {
    isImporting,
    importedData,
    importExcel,
    importCsv,
    exportCsv,
    clearImportedData,
  };
};
