import {
  Admin,
  AdminChatMessage,
  BalanceAdjustment,
  ChatMessage,
  Game,
  Order,
  PromoCode,
  Settings,
  User,
  WalletTopup
} from '../types';

export interface FullBackupPayload {
  games: Game[];
  orders: Order[];
  users: User[];
  admins: Admin[];
  topups: WalletTopup[];
  adjustments: BalanceAdjustment[];
  promocodes: PromoCode[];
  chats: ChatMessage[];
  admin_chats: AdminChatMessage[];
  admin_presences?: Array<{ adminId: string; username?: string; role?: string; lastActive: string }>;
  settings: Settings;
}

export interface SheetsBackupStatus {
  webhookUrl: string;
  spreadsheetId: string;
  hasEnvWebhook: boolean;
  isConfigured: boolean;
  autoSync: boolean;
  lastSyncAt: string | null;
  lastRestoreAt: string | null;
  lastError: string | null;
  isSyncing: boolean;
}

export const DEFAULT_SHEETS_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbypLazSPIXLNrhwU4OXRTkO8THpmWBK-Yj-z9aMk_8Rt2h8qTeTKzqscnwpIkF6H0Ix/exec';
export const DEFAULT_SHEETS_SPREADSHEET_ID = '1cNhBol8IjCcbrSWnwPs-NflWYDsKqJNOHddyaiVKNtE';

const STORAGE_URL_KEY = 'unika_sheets_webhook_url';
const STORAGE_SHEET_ID_KEY = 'unika_sheets_spreadsheet_id';
const STORAGE_AUTOSYNC_KEY = 'unika_sheets_auto_sync';
const STORAGE_LAST_SYNC_KEY = 'unika_sheets_last_sync';
const STORAGE_LAST_RESTORE_KEY = 'unika_sheets_last_restore';

function isValidAppsScriptUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' || parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

class GoogleSheetsBackupService {
  private webhookUrl: string = DEFAULT_SHEETS_WEBHOOK_URL;
  private spreadsheetId: string = DEFAULT_SHEETS_SPREADSHEET_ID;
  private hasEnvWebhook = true;
  private autoSync = true;
  private lastSyncAt: string | null = null;
  private lastRestoreAt: string | null = null;
  private lastError: string | null = null;
  private isSyncing = false;

  constructor() {
    this.restoreConfig();
    this.checkServerStatus();
  }

  private restoreConfig() {
    try {
      const storedUrl = localStorage.getItem(STORAGE_URL_KEY);
      this.webhookUrl = storedUrl && isValidAppsScriptUrl(storedUrl) ? storedUrl : DEFAULT_SHEETS_WEBHOOK_URL;
      const storedSheetId = localStorage.getItem(STORAGE_SHEET_ID_KEY);
      this.spreadsheetId = storedSheetId && storedSheetId.trim() ? storedSheetId.trim() : DEFAULT_SHEETS_SPREADSHEET_ID;
      const storedAuto = localStorage.getItem(STORAGE_AUTOSYNC_KEY);
      this.autoSync = storedAuto === null ? true : storedAuto === 'true';
      this.lastSyncAt = localStorage.getItem(STORAGE_LAST_SYNC_KEY);
      this.lastRestoreAt = localStorage.getItem(STORAGE_LAST_RESTORE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  public async checkServerStatus() {
    try {
      const res = await fetch('/api/sheets-backup/status');
      if (res.ok) {
        const data = await res.json();
        this.hasEnvWebhook = Boolean(data?.hasEnvWebhook);
      }
    } catch {
      // Server status check optional
    }
  }

  public syncConfigFromSettings(settings?: Settings) {
    if (!settings) return;
    if (settings.googleSheetsWebhookUrl && isValidAppsScriptUrl(settings.googleSheetsWebhookUrl)) {
      this.webhookUrl = settings.googleSheetsWebhookUrl.trim();
      try {
        localStorage.setItem(STORAGE_URL_KEY, this.webhookUrl);
      } catch {
        // Ignore storage errors
      }
    }
    if (settings.googleSheetsSpreadsheetId && settings.googleSheetsSpreadsheetId.trim()) {
      this.spreadsheetId = settings.googleSheetsSpreadsheetId.trim();
      try {
        localStorage.setItem(STORAGE_SHEET_ID_KEY, this.spreadsheetId);
      } catch {
        // Ignore storage errors
      }
    }
    if (typeof settings.googleSheetsAutoSync === 'boolean') {
      this.autoSync = settings.googleSheetsAutoSync;
      try {
        localStorage.setItem(STORAGE_AUTOSYNC_KEY, String(this.autoSync));
      } catch {
        // Ignore storage errors
      }
    }
  }

  public setConfig(webhookUrl: string, autoSync: boolean, spreadsheetId?: string) {
    this.webhookUrl = webhookUrl.trim();
    this.autoSync = autoSync;
    if (spreadsheetId !== undefined && spreadsheetId.trim()) {
      this.spreadsheetId = spreadsheetId.trim();
    }
    try {
      localStorage.setItem(STORAGE_URL_KEY, this.webhookUrl);
      localStorage.setItem(STORAGE_SHEET_ID_KEY, this.spreadsheetId);
      localStorage.setItem(STORAGE_AUTOSYNC_KEY, String(this.autoSync));
    } catch {
      // Ignore storage errors
    }
  }

  public isConfigured(overrideUrl?: string): boolean {
    const url = (overrideUrl !== undefined ? overrideUrl : this.webhookUrl).trim();
    return isValidAppsScriptUrl(url) || this.hasEnvWebhook;
  }

  public isAutoSyncEnabled(): boolean {
    return this.autoSync && this.isConfigured();
  }

  public getStatus(): SheetsBackupStatus {
    return {
      webhookUrl: this.webhookUrl,
      spreadsheetId: this.spreadsheetId,
      hasEnvWebhook: this.hasEnvWebhook,
      isConfigured: this.isConfigured(),
      autoSync: this.autoSync,
      lastSyncAt: this.lastSyncAt,
      lastRestoreAt: this.lastRestoreAt,
      lastError: this.lastError,
      isSyncing: this.isSyncing
    };
  }

  private async request(payload: Record<string, any>, overrideUrl?: string): Promise<any> {
    const url = (overrideUrl !== undefined ? overrideUrl : this.webhookUrl).trim();
    if (!this.isConfigured(url)) {
      return { success: false, error: 'Google Sheets Web App URL is not configured.' };
    }

    const requestPayload = {
      spreadsheetId: this.spreadsheetId,
      ...payload
    };

    try {
      const response = await fetch('/api/sheets-backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isValidAppsScriptUrl(url) ? { webhookUrl: url } : {}),
          ...requestPayload
        })
      });

      const data = await response.json();
      if (!response.ok || !data?.success) {
        const msg = data?.error || `Google Sheets sync error (${response.status})`;
        this.lastError = msg;
        return { success: false, error: msg };
      }

      this.lastError = null;
      return data;
    } catch (proxyErr: any) {
      // Fallback: direct text/plain POST (CORS-simple request supported by Apps Script)
      if (isValidAppsScriptUrl(url)) {
        try {
          const directRes = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(requestPayload),
            redirect: 'follow'
          });
          const directData = await directRes.json();
          if (directData?.success) {
            this.lastError = null;
            return directData;
          }
          const msg = directData?.error || 'Google Sheets direct request failed';
          this.lastError = msg;
          return { success: false, error: msg };
        } catch (directErr: any) {
          const msg = directErr?.message || proxyErr?.message || 'Network error reaching Google Sheets';
          this.lastError = msg;
          return { success: false, error: msg };
        }
      }

      const msg = proxyErr?.message || 'Failed to reach Google Sheets backup';
      this.lastError = msg;
      return { success: false, error: msg };
    }
  }

  public async ping(overrideUrl?: string): Promise<{ success: boolean; sheets?: string[]; error?: string }> {
    return this.request({ action: 'ping' }, overrideUrl);
  }

  public async fetchAllFromSheets(overrideUrl?: string): Promise<{ success: boolean; data?: Partial<FullBackupPayload>; error?: string }> {
    const res = await this.request({ action: 'getAll' }, overrideUrl);
    if (res?.success && res.data) {
      this.lastRestoreAt = new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_LAST_RESTORE_KEY, this.lastRestoreAt);
      } catch {
        // Ignore storage errors
      }
    }
    return res;
  }

  public async syncAllToSheets(data: FullBackupPayload, overrideUrl?: string): Promise<{ success: boolean; syncedAt?: string; error?: string }> {
    this.isSyncing = true;
    try {
      const res = await this.request({ action: 'syncAll', data }, overrideUrl);
      if (res?.success) {
        this.lastSyncAt = res.syncedAt || new Date().toISOString();
        try {
          localStorage.setItem(STORAGE_LAST_SYNC_KEY, this.lastSyncAt);
        } catch {
          // Ignore storage errors
        }
      }
      return res;
    } finally {
      this.isSyncing = false;
    }
  }

  public async upsertRecord(sheet: string, record: Record<string, any>): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) return { success: false, error: 'Google Sheets URL not configured' };
    const res = await this.request({ action: 'upsert', sheet, record });
    if (res?.success) {
      this.lastSyncAt = new Date().toISOString();
      try {
        localStorage.setItem(STORAGE_LAST_SYNC_KEY, this.lastSyncAt);
      } catch {
        // Ignore storage errors
      }
    }
    return res;
  }

  public async deleteRecord(sheet: string, id: string): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) return { success: false, error: 'Google Sheets URL not configured' };
    const res = await this.request({ action: 'delete', sheet, id });
    if (res?.success) {
      this.lastSyncAt = new Date().toISOString();
    }
    return res;
  }

  public async saveSettingsToSheets(settings: Settings): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured()) return { success: false, error: 'Google Sheets URL not configured' };
    const res = await this.request({ action: 'saveSettings', settings });
    if (res?.success) {
      this.lastSyncAt = new Date().toISOString();
    }
    return res;
  }

  public async adjustWalletInSheets(
    userIdOrEmail: string,
    delta: number
  ): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    if (!this.isConfigured()) {
      return { success: false, error: 'Google Sheets backup URL not configured' };
    }
    const res = await this.request({
      action: 'adjustWallet',
      userIdOrEmail,
      delta
    });
    if (res?.success) {
      this.lastSyncAt = new Date().toISOString();
    }
    return res;
  }
}

export const googleSheetsBackupService = new GoogleSheetsBackupService();
