// Electron API 래퍼
// Renderer 프로세스에서 Main 프로세스와 통신하기 위한 API

export const api = window.electronAPI;

// 타입 안전한 API 호출 헬퍼
export const safeApiCall = async <T>(
  apiCall: () => Promise<T>,
  fallback?: T
): Promise<T | undefined> => {
  try {
    return await apiCall();
  } catch (error) {
    console.error('API call failed:', error);
    return fallback;
  }
};
