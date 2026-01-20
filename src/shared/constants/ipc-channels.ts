export const IPC_CHANNELS = {
  EMAIL: {
    SEND: 'email:send',
    SEND_BULK: 'email:send-bulk',
    SEND_PROGRESS: 'email:send-progress',
    FETCH: 'email:fetch',
    TEST_CONNECTION: 'email:test-connection',
    START_MONITORING: 'email:start-monitoring',
    STOP_MONITORING: 'email:stop-monitoring',
    ON_NEW_MAIL: 'email:on-new-mail',
  },
  FILE: {
    IMPORT_EXCEL: 'file:import-excel',
    IMPORT_CSV: 'file:import-csv',
    EXPORT_CSV: 'file:export-csv',
    SELECT_FILE: 'file:select-file',
    SELECT_FILES: 'file:select-files',
  },
  STORE: {
    GET: 'store:get',
    SET: 'store:set',
    DELETE: 'store:delete',
    CLEAR: 'store:clear',
    GET_ALL: 'store:get-all',
  },
  WINDOW: {
    MINIMIZE: 'window:minimize',
    MAXIMIZE: 'window:maximize',
    CLOSE: 'window:close',
  },
  DIALOG: {
    SHOW_OPEN: 'dialog:show-open',
    SHOW_SAVE: 'dialog:show-save',
    SHOW_MESSAGE: 'dialog:show-message',
  },
} as const;

export type IpcChannels = typeof IPC_CHANNELS;
