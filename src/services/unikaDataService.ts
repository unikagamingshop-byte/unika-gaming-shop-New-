import {
  collection,
  doc,
  getDocs,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  onSnapshot,
  runTransaction
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import liveData from '../../live_data.json';
import {
  googleSheetsBackupService,
  FullBackupPayload,
  SheetsBackupStatus
} from './googleSheetsBackupService';
import {
  Game,
  Order,
  User,
  Admin,
  WalletTopup,
  BalanceAdjustment,
  ChatMessage,
  AdminChatMessage,
  Settings,
  PromoCode
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write'
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string;
  };
}

export interface BackupDiagnostics {
  dataSource: 'firebase' | 'sheets' | 'cache';
  firebaseStatus: 'connecting' | 'online' | 'offline';
  forcedSheetsFailover: boolean;
  isUsingSheetsPrimary: boolean;
  lastFirebaseError: string | null;
  lastFailoverAt: string | null;
  sheetsStatus: SheetsBackupStatus;
  counts: {
    games: number;
    orders: number;
    users: number;
    admins: number;
    topups: number;
    adjustments: number;
    promoCodes: number;
    chats: number;
    adminChats: number;
  };
}

const CACHE_STORAGE_KEY = 'unika_backup_cache';

/**
 * Deeply strips undefined values from an object or array so Firestore accepts it without errors.
 */
function cleanForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(data)) {
    return data.map(item => cleanForFirestore(item)).filter(item => item !== undefined) as unknown as T;
  }
  if (typeof data === 'object') {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(data as Record<string, any>)) {
      if (val !== undefined) {
        cleaned[key] = cleanForFirestore(val);
      }
    }
    return cleaned as T;
  }
  return data;
}

function upsertInArray<T extends { id?: string }>(arr: T[], item: T): T[] {
  const idx = arr.findIndex(x => String(x.id) === String(item.id));
  if (idx >= 0) {
    const next = [...arr];
    next[idx] = item;
    return next;
  }
  return [item, ...arr];
}

export class UnikaDataService {
  private static instance: UnikaDataService;
  public isFirebaseConnected = false;

  // Failover & engine status
  public dataSource: 'firebase' | 'sheets' | 'cache' = 'firebase';
  public firebaseStatus: 'connecting' | 'online' | 'offline' = 'connecting';
  public forcedSheetsFailover = false;
  public lastFirebaseError: string | null = null;
  public lastFailoverAt: string | null = null;

  private unsubscribers: Array<() => void> = [];
  private sheetsPollTimer: ReturnType<typeof setInterval> | null = null;
  private firebaseRecoveryTimer: ReturnType<typeof setInterval> | null = null;
  private isActivatingFailover = false;
  private isRecheckingFirebase = false;

  // In-memory data store
  private games: Game[] = [];
  private orders: Order[] = [];
  private users: User[] = [];
  private admins: Admin[] = [];
  private topups: WalletTopup[] = [];
  private adjustments: BalanceAdjustment[] = [];
  private chats: ChatMessage[] = [];
  private adminChats: AdminChatMessage[] = [];
  private adminPresences: Record<string, string> = {};
  private promoCodes: PromoCode[] = [];
  private settings: Settings = {
    sliderGameIds: [],
    featuredGameIds: []
  };
  private currentUser: User | null = null;

  private constructor() {
    this.restoreCurrentUser();
    this.restoreCache();
    this.initFirebase();
  }

  public static getInstance(): UnikaDataService {
    if (!UnikaDataService.instance) {
      UnikaDataService.instance = new UnikaDataService();
    }
    return UnikaDataService.instance;
  }

  public isUsingSheetsPrimary(): boolean {
    return this.forcedSheetsFailover || this.dataSource === 'sheets' || this.firebaseStatus === 'offline';
  }

  private logFirestoreError(error: unknown, operationType: OperationType, path: string | null): FirestoreErrorInfo {
    const errInfo: FirestoreErrorInfo = {
      error: error instanceof Error ? error.message : String(error),
      authInfo: {
        userId: this.currentUser?.id,
        email: this.currentUser?.email
      },
      operationType,
      path
    };
    console.warn('Firestore Error:', JSON.stringify(errInfo));
    return errInfo;
  }

  private restoreCurrentUser() {
    try {
      const stored = localStorage.getItem('unika_current_user');
      if (stored) {
        this.currentUser = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Could not restore current user', e);
    }
  }

  private restoreCache() {
    try {
      const raw = localStorage.getItem(CACHE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.games)) this.games = parsed.games;
        if (Array.isArray(parsed.orders)) this.orders = parsed.orders;
        if (Array.isArray(parsed.users)) this.users = parsed.users;
        if (Array.isArray(parsed.admins)) this.admins = parsed.admins;
        if (Array.isArray(parsed.topups)) this.topups = parsed.topups;
        if (Array.isArray(parsed.adjustments)) this.adjustments = parsed.adjustments;
        if (Array.isArray(parsed.promoCodes)) this.promoCodes = parsed.promoCodes;
        if (Array.isArray(parsed.chats)) this.chats = parsed.chats;
        if (Array.isArray(parsed.adminChats)) this.adminChats = parsed.adminChats;
        if (parsed.adminPresences && typeof parsed.adminPresences === 'object') {
          this.adminPresences = parsed.adminPresences;
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          this.settings = parsed.settings;
          googleSheetsBackupService.syncConfigFromSettings(this.settings);
        }
      }
    } catch {
      // Ignore cache restore failures
    }
  }

  private saveCache() {
    try {
      const snapshot = {
        games: this.games,
        orders: this.orders,
        users: this.users,
        admins: this.admins,
        topups: this.topups,
        adjustments: this.adjustments,
        promoCodes: this.promoCodes,
        chats: this.chats,
        adminChats: this.adminChats,
        adminPresences: this.adminPresences,
        settings: this.settings,
        cachedAt: new Date().toISOString()
      };
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore localStorage quota exceeded
    }
  }

  public async testConnection(): Promise<boolean> {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
      return true;
    } catch (error: any) {
      this.logFirestoreError(error, OperationType.GET, 'test/connection');
      return false;
    }
  }

  private async initFirebase() {
    this.firebaseStatus = 'connecting';
    this.setupFirestoreListeners();

    const online = await this.testConnection();
    if (online && !this.forcedSheetsFailover) {
      this.firebaseStatus = 'online';
      this.isFirebaseConnected = true;
      this.dataSource = 'firebase';
      this.lastFirebaseError = null;
      await this.seedInitialDataIfEmpty();
      this.triggerLocalUpdate();
    } else if (!online) {
      await this.handleFirebaseFailure(
        new Error('Firebase server unreachable or offline'),
        'test/connection',
        OperationType.GET
      );
    }
  }

  private clearFirestoreListeners() {
    while (this.unsubscribers.length > 0) {
      const unsub = this.unsubscribers.pop();
      try {
        if (unsub) unsub();
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  private stopFailoverTimers() {
    if (this.sheetsPollTimer) {
      clearInterval(this.sheetsPollTimer);
      this.sheetsPollTimer = null;
    }
    if (this.firebaseRecoveryTimer) {
      clearInterval(this.firebaseRecoveryTimer);
      this.firebaseRecoveryTimer = null;
    }
  }

  private startFailoverTimers(isManualTest: boolean) {
    this.stopFailoverTimers();

    // Poll Google Sheets every 20s while running on secondary backup
    this.sheetsPollTimer = setInterval(() => {
      if (this.isUsingSheetsPrimary() && googleSheetsBackupService.isConfigured()) {
        this.loadFromSheetsIntoMemory().catch(() => {});
      }
    }, 20000);

    // Probe Firebase every 45s to automatically restore primary engine when Firebase recovers
    if (!isManualTest) {
      this.firebaseRecoveryTimer = setInterval(() => {
        if (!this.forcedSheetsFailover && this.firebaseStatus !== 'online') {
          this.recheckFirebaseConnection().catch(() => {});
        }
      }, 45000);
    }
  }

  private async handleFirebaseFailure(error: unknown, path: string, opType: OperationType) {
    const info = this.logFirestoreError(error, opType, path);
    this.lastFirebaseError = info.error;
    this.firebaseStatus = 'offline';
    this.isFirebaseConnected = false;

    if (this.dataSource !== 'sheets') {
      await this.activateSheetsFailover(false);
    } else {
      this.triggerLocalUpdate();
    }
  }

  public async activateSheetsFailover(isManualTest = false): Promise<boolean> {
    if (this.isActivatingFailover) return false;
    this.isActivatingFailover = true;

    try {
      this.dataSource = 'sheets';
      this.lastFailoverAt = new Date().toISOString();

      let loadedFromSheets = false;
      if (googleSheetsBackupService.isConfigured()) {
        loadedFromSheets = await this.loadFromSheetsIntoMemory();
      }

      if (!loadedFromSheets && this.games.length === 0) {
        // Fallback to cache or baseline live_data.json if neither Firestore nor Sheets has loaded yet
        this.restoreCache();
        if (this.games.length === 0 && liveData) {
          if (Array.isArray(liveData.games)) this.games = liveData.games as Game[];
          if (Array.isArray(liveData.admins)) this.admins = liveData.admins as Admin[];
          if (Array.isArray(liveData.users)) this.users = liveData.users as User[];
          if (Array.isArray(liveData.orders)) this.orders = liveData.orders as Order[];
          if (liveData.settings) this.settings = liveData.settings as Settings;
          this.dataSource = googleSheetsBackupService.isConfigured() ? 'sheets' : 'cache';
        }
      }

      this.startFailoverTimers(isManualTest);
      this.triggerLocalUpdate();
      return loadedFromSheets;
    } finally {
      this.isActivatingFailover = false;
    }
  }

  public async recheckFirebaseConnection(): Promise<boolean> {
    if (this.isRecheckingFirebase) return false;
    this.isRecheckingFirebase = true;

    try {
      const online = await this.testConnection();
      if (online) {
        this.firebaseStatus = 'online';
        this.isFirebaseConnected = true;
        this.lastFirebaseError = null;

        if (!this.forcedSheetsFailover) {
          this.dataSource = 'firebase';
          this.stopFailoverTimers();
          this.clearFirestoreListeners();
          this.setupFirestoreListeners();
        }
        this.triggerLocalUpdate();
        return true;
      }

      this.firebaseStatus = 'offline';
      this.isFirebaseConnected = false;
      this.triggerLocalUpdate();
      return false;
    } finally {
      this.isRecheckingFirebase = false;
    }
  }

  public async setForcedFailover(enabled: boolean): Promise<void> {
    this.forcedSheetsFailover = enabled;
    if (enabled) {
      await this.activateSheetsFailover(true);
    } else {
      const online = await this.recheckFirebaseConnection();
      if (!online) {
        await this.activateSheetsFailover(false);
      }
    }
    this.triggerLocalUpdate();
  }

  private applySheetsPayload(payload: Partial<FullBackupPayload>) {
    if (Array.isArray(payload.games)) {
      const nextGames = [...payload.games];
      nextGames.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      this.games = nextGames;
    }
    if (Array.isArray(payload.orders)) {
      const nextOrders = [...payload.orders];
      nextOrders.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.orders = nextOrders;
    }
    if (Array.isArray(payload.users)) {
      this.users = [...payload.users];
      if (this.currentUser) {
        const updatedMe = this.users.find(
          u => u.id === this.currentUser?.id || u.email?.toLowerCase() === this.currentUser?.email?.toLowerCase()
        );
        if (updatedMe) {
          this.currentUser = updatedMe;
          localStorage.setItem('unika_current_user', JSON.stringify(updatedMe));
        }
      }
    }
    if (Array.isArray(payload.admins)) {
      this.admins = [...payload.admins];
    }
    if (Array.isArray(payload.topups)) {
      const nextTopups = [...payload.topups];
      nextTopups.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.topups = nextTopups;
    }
    if (Array.isArray(payload.adjustments)) {
      const nextAdj = [...payload.adjustments];
      nextAdj.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
      this.adjustments = nextAdj;
    }
    if (Array.isArray(payload.promocodes)) {
      const nextPromos = [...payload.promocodes];
      nextPromos.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      this.promoCodes = nextPromos;
    }
    if (Array.isArray(payload.chats)) {
      const nextChats = [...payload.chats];
      nextChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
      this.chats = nextChats;
    }
    if (Array.isArray(payload.admin_chats)) {
      const nextAdminChats = [...payload.admin_chats];
      nextAdminChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
      this.adminChats = nextAdminChats;
    }
    if (Array.isArray(payload.admin_presences)) {
      const nextPresences: Record<string, string> = {};
      for (const row of payload.admin_presences) {
        if (row && row.adminId && row.lastActive) {
          nextPresences[row.adminId] = row.lastActive;
          if (row.username) {
            nextPresences[row.username.toLowerCase()] = row.lastActive;
          }
        }
      }
      this.adminPresences = nextPresences;
    }
    if (payload.settings && typeof payload.settings === 'object' && Object.keys(payload.settings).length > 0) {
      this.settings = {
        sliderGameIds: [],
        featuredGameIds: [],
        ...payload.settings
      };
      googleSheetsBackupService.syncConfigFromSettings(this.settings);
    }

    this.saveCache();
    this.triggerLocalUpdate();
  }

  private async loadFromSheetsIntoMemory(overrideUrl?: string): Promise<boolean> {
    const res = await googleSheetsBackupService.fetchAllFromSheets(overrideUrl);
    if (!res.success || !res.data) {
      return false;
    }
    this.applySheetsPayload(res.data);
    return true;
  }

  private buildFullBackupPayload(): FullBackupPayload {
    const presenceRows: Array<{ adminId: string; username?: string; role?: string; lastActive: string }> = [];
    const seenAdmins = new Set<string>();
    for (const adm of this.admins) {
      const admId = adm.id || adm.username;
      const lastActive = this.adminPresences[admId] || this.adminPresences[adm.username?.toLowerCase() || ''];
      if (admId && lastActive && !seenAdmins.has(admId)) {
        seenAdmins.add(admId);
        presenceRows.push({
          adminId: admId,
          username: adm.username,
          role: adm.role,
          lastActive
        });
      }
    }

    return {
      games: this.games,
      orders: this.orders,
      users: this.users,
      admins: this.admins,
      topups: this.topups,
      adjustments: this.adjustments,
      promocodes: this.promoCodes,
      chats: this.chats,
      admin_chats: this.adminChats,
      admin_presences: presenceRows,
      settings: this.settings
    };
  }

  public async backupAllToSheets(overrideUrl?: string): Promise<{ success: boolean; syncedAt?: string; error?: string }> {
    const payload = this.buildFullBackupPayload();
    const res = await googleSheetsBackupService.syncAllToSheets(payload, overrideUrl);
    this.triggerLocalUpdate();
    return res;
  }

  public async restoreFromSheets(
    pushToFirebaseIfOnline = false,
    overrideUrl?: string
  ): Promise<{ success: boolean; error?: string }> {
    const res = await googleSheetsBackupService.fetchAllFromSheets(overrideUrl);
    if (!res.success || !res.data) {
      return { success: false, error: res.error || 'Failed to read backup from Google Sheets' };
    }

    this.applySheetsPayload(res.data);

    if (pushToFirebaseIfOnline && this.firebaseStatus === 'online' && !this.forcedSheetsFailover) {
      try {
        for (const g of this.games) await setDoc(doc(db, 'games', String(g.id)), cleanForFirestore(g));
        for (const o of this.orders) await setDoc(doc(db, 'orders', String(o.id)), cleanForFirestore(o));
        for (const u of this.users) await setDoc(doc(db, 'users', String(u.id)), cleanForFirestore(u));
        for (const a of this.admins) await setDoc(doc(db, 'admins', String(a.id)), cleanForFirestore(a));
        for (const t of this.topups) await setDoc(doc(db, 'topups', String(t.id)), cleanForFirestore(t));
        for (const adj of this.adjustments) await setDoc(doc(db, 'adjustments', String(adj.id)), cleanForFirestore(adj));
        for (const p of this.promoCodes) await setDoc(doc(db, 'promocodes', String(p.id)), cleanForFirestore(p));
        for (const c of this.chats) await setDoc(doc(db, 'chats', String(c.id)), cleanForFirestore(c));
        for (const ac of this.adminChats) await setDoc(doc(db, 'admin_chats', String(ac.id)), cleanForFirestore(ac));
        await setDoc(doc(db, 'settings', 'general'), cleanForFirestore(this.settings));
      } catch (err) {
        this.logFirestoreError(err, OperationType.WRITE, 'restoreFromSheets');
      }
    }

    this.triggerLocalUpdate();
    return { success: true };
  }

  public getBackupDiagnostics(): BackupDiagnostics {
    return {
      dataSource: this.dataSource,
      firebaseStatus: this.firebaseStatus,
      forcedSheetsFailover: this.forcedSheetsFailover,
      isUsingSheetsPrimary: this.isUsingSheetsPrimary(),
      lastFirebaseError: this.lastFirebaseError,
      lastFailoverAt: this.lastFailoverAt,
      sheetsStatus: googleSheetsBackupService.getStatus(),
      counts: {
        games: this.games.length,
        orders: this.orders.length,
        users: this.users.length,
        admins: this.admins.length,
        topups: this.topups.length,
        adjustments: this.adjustments.length,
        promoCodes: this.promoCodes.length,
        chats: this.chats.length,
        adminChats: this.adminChats.length
      }
    };
  }

  private mirrorUpsert(sheet: string, record: Record<string, any>) {
    if (googleSheetsBackupService.isAutoSyncEnabled()) {
      googleSheetsBackupService.upsertRecord(sheet, record).catch(() => {});
    }
  }

  private mirrorDelete(sheet: string, id: string) {
    if (googleSheetsBackupService.isAutoSyncEnabled()) {
      googleSheetsBackupService.deleteRecord(sheet, id).catch(() => {});
    }
  }

  private async seedInitialDataIfEmpty() {
    try {
      const gamesSnap = await getDocs(collection(db, 'games'));
      if (gamesSnap.empty && liveData.games && liveData.games.length > 0) {
        for (const g of liveData.games) {
          await setDoc(doc(db, 'games', String(g.id)), cleanForFirestore(g));
        }
      }

      const adminsSnap = await getDocs(collection(db, 'admins'));
      if (adminsSnap.empty && liveData.admins && liveData.admins.length > 0) {
        for (const a of liveData.admins) {
          await setDoc(doc(db, 'admins', String(a.id)), cleanForFirestore(a));
        }
      }

      const usersSnap = await getDocs(collection(db, 'users'));
      if (usersSnap.empty && liveData.users && liveData.users.length > 0) {
        for (const u of liveData.users) {
          await setDoc(doc(db, 'users', String(u.id)), cleanForFirestore(u));
        }
      }

      const ordersSnap = await getDocs(collection(db, 'orders'));
      if (ordersSnap.empty && liveData.orders && liveData.orders.length > 0) {
        for (const o of liveData.orders) {
          await setDoc(doc(db, 'orders', String(o.id)), cleanForFirestore(o));
        }
      }

      if (liveData.settings) {
        const settingsSnap = await getDoc(doc(db, 'settings', 'general'));
        if (!settingsSnap.exists()) {
          await setDoc(doc(db, 'settings', 'general'), cleanForFirestore(liveData.settings));
        }
      }
    } catch (err) {
      this.logFirestoreError(err, OperationType.WRITE, 'seedInitialDataIfEmpty');
    }
  }

  private onFirebaseSnapshotOnline() {
    if (this.forcedSheetsFailover) return;
    if (this.firebaseStatus !== 'online' || this.dataSource !== 'firebase') {
      this.firebaseStatus = 'online';
      this.isFirebaseConnected = true;
      this.dataSource = 'firebase';
      this.lastFirebaseError = null;
      this.stopFailoverTimers();
    }
  }

  private setupFirestoreListeners() {
    this.clearFirestoreListeners();

    // 1. Games Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'games'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteGames: Game[] = [];
          snapshot.forEach(docSnap => {
            remoteGames.push({ id: docSnap.id, ...docSnap.data() } as Game);
          });
          remoteGames.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
          this.games = remoteGames;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'games', OperationType.LIST)
      )
    );

    // 2. Orders Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'orders'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteOrders: Order[] = [];
          snapshot.forEach(docSnap => {
            remoteOrders.push({ id: docSnap.id, ...docSnap.data() } as Order);
          });
          remoteOrders.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
          this.orders = remoteOrders;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'orders', OperationType.LIST)
      )
    );

    // 3. Users Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'users'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteUsers: User[] = [];
          snapshot.forEach(docSnap => {
            remoteUsers.push({ id: docSnap.id, ...docSnap.data() } as User);
          });
          this.users = remoteUsers;

          if (this.currentUser) {
            const updatedMe = this.users.find(u => u.id === this.currentUser?.id);
            if (updatedMe) {
              this.currentUser = updatedMe;
              localStorage.setItem('unika_current_user', JSON.stringify(updatedMe));
            }
          }
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'users', OperationType.LIST)
      )
    );

    // 4. Admins Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'admins'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteAdmins: Admin[] = [];
          snapshot.forEach(docSnap => {
            remoteAdmins.push({ id: docSnap.id, ...docSnap.data() } as Admin);
          });
          this.admins = remoteAdmins;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'admins', OperationType.LIST)
      )
    );

    // 5. Settings Listener
    this.unsubscribers.push(
      onSnapshot(
        doc(db, 'settings', 'general'),
        (docSnap) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          if (docSnap.exists()) {
            this.settings = docSnap.data() as Settings;
            googleSheetsBackupService.syncConfigFromSettings(this.settings);
            this.saveCache();
            this.triggerLocalUpdate();
          }
        },
        (err) => this.handleFirebaseFailure(err, 'settings/general', OperationType.GET)
      )
    );

    // 6. Chats Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'chats'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteChats: ChatMessage[] = [];
          snapshot.forEach(docSnap => {
            remoteChats.push({ id: docSnap.id, ...docSnap.data() } as ChatMessage);
          });
          remoteChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
          this.chats = remoteChats;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'chats', OperationType.LIST)
      )
    );

    // 7. Wallet Top-ups Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'topups'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteTopups: WalletTopup[] = [];
          snapshot.forEach(docSnap => {
            remoteTopups.push({ id: docSnap.id, ...docSnap.data() } as WalletTopup);
          });
          remoteTopups.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
          this.topups = remoteTopups;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'topups', OperationType.LIST)
      )
    );

    // 8. Balance Adjustments Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'adjustments'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteAdjustments: BalanceAdjustment[] = [];
          snapshot.forEach(docSnap => {
            remoteAdjustments.push({ id: docSnap.id, ...docSnap.data() } as BalanceAdjustment);
          });
          remoteAdjustments.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
          this.adjustments = remoteAdjustments;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'adjustments', OperationType.LIST)
      )
    );

    // 9. Promo Codes Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'promocodes'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remotePromos: PromoCode[] = [];
          snapshot.forEach(docSnap => {
            remotePromos.push({ id: docSnap.id, ...docSnap.data() } as PromoCode);
          });
          remotePromos.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
          this.promoCodes = remotePromos;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'promocodes', OperationType.LIST)
      )
    );

    // 10. Admin Internal Chats Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'admin_chats'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remoteAdminChats: AdminChatMessage[] = [];
          snapshot.forEach(docSnap => {
            remoteAdminChats.push({ id: docSnap.id, ...docSnap.data() } as AdminChatMessage);
          });
          remoteAdminChats.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
          this.adminChats = remoteAdminChats;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'admin_chats', OperationType.LIST)
      )
    );

    // 11. Admin Online Presences Listener
    this.unsubscribers.push(
      onSnapshot(
        collection(db, 'admin_presences'),
        (snapshot) => {
          if (this.forcedSheetsFailover) return;
          this.onFirebaseSnapshotOnline();
          const remotePresences: Record<string, string> = {};
          snapshot.forEach(docSnap => {
            const data = docSnap.data();
            if (data.adminId && data.lastActive) {
              remotePresences[data.adminId] = data.lastActive;
              if (data.username) {
                remotePresences[data.username.toLowerCase()] = data.lastActive;
              }
            }
          });
          this.adminPresences = remotePresences;
          this.saveCache();
          this.triggerLocalUpdate();
        },
        (err) => this.handleFirebaseFailure(err, 'admin_presences', OperationType.LIST)
      )
    );
  }

  public triggerLocalUpdate() {
    window.dispatchEvent(new CustomEvent('unika_data_updated'));
  }

  public async fetchInitialData(): Promise<boolean> {
    if (this.isUsingSheetsPrimary() && googleSheetsBackupService.isConfigured()) {
      return this.loadFromSheetsIntoMemory();
    }
    return true;
  }

  // ==========================================
  // GAMES CRUD
  // ==========================================
  public getGames(): Game[] {
    return this.games;
  }

  public async saveGame(game: Game): Promise<{ success: boolean }> {
    const cleanGame = cleanForFirestore(game);
    this.games = upsertInArray(this.games, cleanGame).sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('games', cleanGame);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'games', String(game.id)), cleanGame);
      this.mirrorUpsert('games', cleanGame);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `games/${game.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('games', cleanGame);
      return { success: true };
    }
  }

  public async deleteGame(id: string): Promise<{ success: boolean }> {
    this.games = this.games.filter(g => String(g.id) !== String(id));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.deleteRecord('games', id);
      return { success: true };
    }

    try {
      await deleteDoc(doc(db, 'games', String(id)));
      this.mirrorDelete('games', id);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `games/${id}`, OperationType.DELETE);
      await googleSheetsBackupService.deleteRecord('games', id);
      return { success: true };
    }
  }

  // ==========================================
  // ORDERS CRUD
  // ==========================================
  public getOrders(): Order[] {
    return this.orders;
  }

  public async saveOrder(order: Order): Promise<{ success: boolean }> {
    if (!order.id) {
      order.id = 'ORD' + Date.now();
    }
    const cleanOrder = cleanForFirestore(order);
    this.orders = upsertInArray(this.orders, cleanOrder).sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('orders', cleanOrder);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'orders', String(order.id)), cleanOrder);
      this.mirrorUpsert('orders', cleanOrder);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `orders/${order.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('orders', cleanOrder);
      return { success: true };
    }
  }

  // ==========================================
  // USERS CRUD
  // ==========================================
  public getUsers(): User[] {
    return this.users;
  }

  public getCurrentUser(): User | null {
    return this.currentUser;
  }

  public async loginUser(email: string, pass: string): Promise<User | null> {
    const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === pass);
    if (user) {
      this.currentUser = user;
      localStorage.setItem('unika_current_user', JSON.stringify(user));
      return user;
    }
    return null;
  }

  public logoutUser() {
    this.currentUser = null;
    localStorage.removeItem('unika_current_user');
  }

  public async registerUser(name: string, email: string, phone: string, pass: string, photo?: string): Promise<User> {
    const existing = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('Email already registered.');
    }
    const newUser: User = {
      id: 'USR' + Date.now(),
      name,
      email,
      whatsapp: phone,
      password: pass,
      photo: photo || '',
      joinDate: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      walletBalance: 0,
      totalSpent: 0,
      orderCount: 0
    };

    const cleanUser = cleanForFirestore(newUser);
    this.users = upsertInArray(this.users, cleanUser);
    this.currentUser = newUser;
    localStorage.setItem('unika_current_user', JSON.stringify(newUser));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('users', cleanUser);
      return newUser;
    }

    try {
      await setDoc(doc(db, 'users', newUser.id), cleanUser);
      this.mirrorUpsert('users', cleanUser);
    } catch (err) {
      await this.handleFirebaseFailure(err, `users/${newUser.id}`, OperationType.CREATE);
      await googleSheetsBackupService.upsertRecord('users', cleanUser);
    }

    return newUser;
  }

  public async updateUser(user: User): Promise<{ success: boolean }> {
    const cleanUser = cleanForFirestore(user);
    this.users = upsertInArray(this.users, cleanUser);
    if (this.currentUser?.id === user.id) {
      this.currentUser = { ...this.currentUser, ...user };
      localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
    }
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('users', cleanUser);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'users', String(user.id)), cleanUser, { merge: true });
      this.mirrorUpsert('users', cleanUser);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `users/${user.id}`, OperationType.UPDATE);
      await googleSheetsBackupService.upsertRecord('users', cleanUser);
      return { success: true };
    }
  }

  public async deleteUser(id: string): Promise<{ success: boolean }> {
    this.users = this.users.filter(u => String(u.id) !== String(id));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.deleteRecord('users', id);
      return { success: true };
    }

    try {
      await deleteDoc(doc(db, 'users', String(id)));
      this.mirrorDelete('users', id);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `users/${id}`, OperationType.DELETE);
      await googleSheetsBackupService.deleteRecord('users', id);
      return { success: true };
    }
  }

  private async adjustWalletViaSheets(
    user: User,
    delta: number
  ): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    const currentBalance = Number(user.walletBalance || 0);
    if (delta < 0 && currentBalance < Math.abs(delta)) {
      return { success: false, error: `Insufficient wallet balance. Available: ৳${currentBalance}` };
    }

    if (googleSheetsBackupService.isConfigured()) {
      const sheetRes = await googleSheetsBackupService.adjustWalletInSheets(user.id, delta);
      if (sheetRes.success && sheetRes.newBalance !== undefined) {
        const updatedUser: User = { ...user, walletBalance: sheetRes.newBalance };
        this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
        if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
          this.currentUser = { ...this.currentUser, walletBalance: sheetRes.newBalance };
          localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
        }
        this.saveCache();
        this.triggerLocalUpdate();
        return { success: true, newBalance: sheetRes.newBalance, user: updatedUser };
      }
      if (sheetRes.error && sheetRes.error.toLowerCase().includes('insufficient')) {
        return { success: false, error: sheetRes.error };
      }
    }

    // Fallback local state update
    const updatedBalance = Math.max(0, Math.round((currentBalance + delta) * 100) / 100);
    const updatedUser: User = { ...user, walletBalance: updatedBalance };
    this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
    if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
      this.currentUser = { ...this.currentUser, walletBalance: updatedBalance };
      localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
    }
    this.saveCache();
    this.triggerLocalUpdate();
    return { success: true, newBalance: updatedBalance, user: updatedUser };
  }

  public async deductWalletBalance(
    userIdOrEmail: string,
    amount: number
  ): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    try {
      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      if (!user) return { success: false, error: 'User not found' };

      const debitAmount = Number(amount) || 0;
      if (debitAmount < 0) return { success: false, error: 'Invalid deduction amount.' };

      if (this.isUsingSheetsPrimary()) {
        return this.adjustWalletViaSheets(user, -debitAmount);
      }

      const userRef = doc(db, 'users', String(user.id));
      const newBalance = await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = userSnap.exists()
          ? Number(userSnap.data().walletBalance || 0)
          : Number(user.walletBalance || 0);

        if (currentBalance < debitAmount) {
          throw new Error(`Insufficient wallet balance. Available: ৳${currentBalance}`);
        }

        const updatedBalance = Math.max(0, Math.round((currentBalance - debitAmount) * 100) / 100);
        if (userSnap.exists()) {
          transaction.update(userRef, { walletBalance: updatedBalance });
        } else {
          transaction.set(userRef, cleanForFirestore({ ...user, walletBalance: updatedBalance }), { merge: true });
        }
        return updatedBalance;
      });

      const updatedUser: User = { ...user, walletBalance: newBalance };
      this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
      if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
        this.currentUser = { ...this.currentUser, walletBalance: newBalance };
        localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
      }
      this.saveCache();
      this.mirrorUpsert('users', cleanForFirestore(updatedUser));
      this.triggerLocalUpdate();
      return { success: true, newBalance, user: updatedUser };
    } catch (e: any) {
      const msg = String(e?.message || '');
      if (msg.toLowerCase().includes('insufficient wallet balance')) {
        return { success: false, error: msg };
      }

      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      await this.handleFirebaseFailure(e, `users/${user?.id || cleanKey}`, OperationType.UPDATE);
      if (user) {
        return this.adjustWalletViaSheets(user, -(Number(amount) || 0));
      }
      return { success: false, error: msg || 'Database error' };
    }
  }

  public async refundWalletBalance(
    userIdOrEmail: string,
    amount: number
  ): Promise<{ success: boolean; newBalance?: number; user?: User; error?: string }> {
    try {
      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      if (!user) return { success: false, error: 'User account not found for wallet refund.' };

      const creditAmount = Number(amount) || 0;
      if (creditAmount <= 0) return { success: true, newBalance: Number(user.walletBalance || 0), user };

      if (this.isUsingSheetsPrimary()) {
        return this.adjustWalletViaSheets(user, creditAmount);
      }

      const userRef = doc(db, 'users', String(user.id));
      const newBalance = await runTransaction(db, async (transaction) => {
        const userSnap = await transaction.get(userRef);
        const currentBalance = userSnap.exists()
          ? Number(userSnap.data().walletBalance || 0)
          : Number(user.walletBalance || 0);

        const updatedBalance = Math.round((currentBalance + creditAmount) * 100) / 100;
        if (userSnap.exists()) {
          transaction.update(userRef, { walletBalance: updatedBalance });
        } else {
          transaction.set(userRef, cleanForFirestore({ ...user, walletBalance: updatedBalance }), { merge: true });
        }
        return updatedBalance;
      });

      const updatedUser: User = { ...user, walletBalance: newBalance };
      this.users = this.users.map(u => (u.id === user.id ? updatedUser : u));
      if (this.currentUser?.id === user.id || this.currentUser?.email?.toLowerCase() === user.email?.toLowerCase()) {
        this.currentUser = { ...this.currentUser, walletBalance: newBalance };
        localStorage.setItem('unika_current_user', JSON.stringify(this.currentUser));
      }
      this.saveCache();
      this.mirrorUpsert('users', cleanForFirestore(updatedUser));
      this.triggerLocalUpdate();
      return { success: true, newBalance, user: updatedUser };
    } catch (e: any) {
      const cleanKey = String(userIdOrEmail || '').trim();
      const user = this.users.find(
        u => u.id === cleanKey || u.email?.toLowerCase().trim() === cleanKey.toLowerCase()
      );
      await this.handleFirebaseFailure(e, `users/${user?.id || cleanKey}`, OperationType.UPDATE);
      if (user) {
        return this.adjustWalletViaSheets(user, Number(amount) || 0);
      }
      return { success: false, error: e?.message || 'Database error during refund' };
    }
  }

  // ==========================================
  // ADMINS CRUD
  // ==========================================
  public getAdmins(): Admin[] {
    return this.admins;
  }

  public async saveAdmin(admin: Admin): Promise<{ success: boolean }> {
    if (!admin.id) admin.id = 'ADM' + Date.now();
    const cleanAdmin = cleanForFirestore(admin);
    this.admins = upsertInArray(this.admins, cleanAdmin);
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('admins', cleanAdmin);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'admins', String(admin.id)), cleanAdmin);
      this.mirrorUpsert('admins', cleanAdmin);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `admins/${admin.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('admins', cleanAdmin);
      return { success: true };
    }
  }

  public async deleteAdmin(id: string): Promise<{ success: boolean }> {
    this.admins = this.admins.filter(a => String(a.id) !== String(id));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.deleteRecord('admins', id);
      return { success: true };
    }

    try {
      await deleteDoc(doc(db, 'admins', String(id)));
      this.mirrorDelete('admins', id);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `admins/${id}`, OperationType.DELETE);
      await googleSheetsBackupService.deleteRecord('admins', id);
      return { success: true };
    }
  }

  // ==========================================
  // SETTINGS CRUD
  // ==========================================
  public getSettings(): Settings {
    return this.settings;
  }

  public async saveSettings(settings: Settings) {
    const cleanSettings = cleanForFirestore(settings);
    this.settings = cleanSettings;
    googleSheetsBackupService.syncConfigFromSettings(cleanSettings);
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.saveSettingsToSheets(cleanSettings);
      return;
    }

    try {
      await setDoc(doc(db, 'settings', 'general'), cleanSettings);
      if (googleSheetsBackupService.isAutoSyncEnabled()) {
        googleSheetsBackupService.saveSettingsToSheets(cleanSettings).catch(() => {});
      }
    } catch (err) {
      await this.handleFirebaseFailure(err, 'settings/general', OperationType.WRITE);
      await googleSheetsBackupService.saveSettingsToSheets(cleanSettings);
    }
  }

  // ==========================================
  // CHATS CRUD
  // ==========================================
  public getChats(): ChatMessage[] {
    return this.chats;
  }

  public async saveChatMessage(msg: ChatMessage): Promise<{ success: boolean; error?: string }> {
    if (!msg.id) msg.id = 'MSG' + Date.now() + Math.floor(Math.random() * 1000);
    const cleanMsg = cleanForFirestore(msg);
    this.chats = upsertInArray(this.chats, cleanMsg).sort(
      (a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('chats', cleanMsg);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'chats', String(msg.id)), cleanMsg);
      this.mirrorUpsert('chats', cleanMsg);
      return { success: true };
    } catch (e) {
      await this.handleFirebaseFailure(e, `chats/${msg.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('chats', cleanMsg);
      return { success: true };
    }
  }

  // ==========================================
  // WALLET TOPUPS
  // ==========================================
  public getWalletTopups(): WalletTopup[] {
    return this.topups;
  }

  public async submitWalletTopup(topup: WalletTopup): Promise<{ success: boolean }> {
    if (!topup.id) topup.id = 'WT' + Date.now();
    const cleanTopup = cleanForFirestore(topup);
    this.topups = upsertInArray(this.topups, cleanTopup).sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('topups', cleanTopup);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'topups', String(topup.id)), cleanTopup);
      this.mirrorUpsert('topups', cleanTopup);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `topups/${topup.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('topups', cleanTopup);
      return { success: true };
    }
  }

  public async updateWalletTopup(topup: WalletTopup): Promise<{ success: boolean; error?: string }> {
    const cleanTopup = cleanForFirestore(topup);
    this.topups = upsertInArray(this.topups, cleanTopup).sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('topups', cleanTopup);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'topups', String(topup.id)), cleanTopup, { merge: true });
      this.mirrorUpsert('topups', cleanTopup);
      return { success: true };
    } catch (e) {
      await this.handleFirebaseFailure(e, `topups/${topup.id}`, OperationType.UPDATE);
      await googleSheetsBackupService.upsertRecord('topups', cleanTopup);
      return { success: true };
    }
  }

  public async approveWalletTopup(idOrTrx: string): Promise<{ success: boolean; error?: string }> {
    const topup = this.topups.find(t => t.id === idOrTrx || t.transactionId === idOrTrx);
    if (!topup) return { success: false, error: 'Topup request not found.' };
    if (topup.status === 'Completed') return { success: false, error: 'Already completed.' };

    const user = this.users.find(u => u.email === topup.userEmail);
    if (!user) return { success: false, error: 'User not found for this topup.' };

    const currentBalance = Number(user.walletBalance || 0);
    const updatedUser = cleanForFirestore({ ...user, walletBalance: currentBalance + Number(topup.amount) });
    const targetTopup = cleanForFirestore({ ...topup, status: 'Completed' as const });

    if (this.isUsingSheetsPrimary()) {
      await this.adjustWalletViaSheets(user, Number(topup.amount));
      this.topups = upsertInArray(this.topups, targetTopup);
      this.saveCache();
      await googleSheetsBackupService.upsertRecord('topups', targetTopup);
      this.triggerLocalUpdate();
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'users', String(user.id)), updatedUser, { merge: true });
      await setDoc(doc(db, 'topups', String(targetTopup.id)), targetTopup, { merge: true });

      this.users = upsertInArray(this.users, updatedUser);
      this.topups = upsertInArray(this.topups, targetTopup);
      this.saveCache();
      this.mirrorUpsert('users', updatedUser);
      this.mirrorUpsert('topups', targetTopup);
      this.triggerLocalUpdate();
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `topups/${targetTopup.id}`, OperationType.UPDATE);
      await this.adjustWalletViaSheets(user, Number(topup.amount));
      await googleSheetsBackupService.upsertRecord('topups', targetTopup);
      this.triggerLocalUpdate();
      return { success: true };
    }
  }

  // ==========================================
  // BALANCE ADJUSTMENTS
  // ==========================================
  public getAdjustments(): BalanceAdjustment[] {
    return this.adjustments;
  }

  public async saveAdjustment(adj: BalanceAdjustment): Promise<{ success: boolean }> {
    if (!adj.id) adj.id = 'ADJ' + Date.now();
    const cleanAdj = cleanForFirestore(adj);
    this.adjustments = upsertInArray(this.adjustments, cleanAdj).sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('adjustments', cleanAdj);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'adjustments', String(adj.id)), cleanAdj);
      this.mirrorUpsert('adjustments', cleanAdj);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `adjustments/${adj.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('adjustments', cleanAdj);
      return { success: true };
    }
  }

  // ==========================================
  // PROMO CODES CRUD
  // ==========================================
  public getPromoCodes(): PromoCode[] {
    return this.promoCodes;
  }

  public async savePromoCode(promo: PromoCode): Promise<{ success: boolean; error?: string }> {
    if (!promo.id) {
      promo.id = 'PROMO-' + Date.now();
    }
    promo.code = promo.code.trim().toUpperCase();

    const existing = this.promoCodes.find(p => p.code === promo.code && p.id !== promo.id);
    if (existing) {
      return { success: false, error: 'A promo code with this exact code already exists.' };
    }

    const cleanPromo = cleanForFirestore(promo);
    this.promoCodes = upsertInArray(this.promoCodes, cleanPromo).sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('promocodes', cleanPromo);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'promocodes', String(promo.id)), cleanPromo);
      this.mirrorUpsert('promocodes', cleanPromo);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `promocodes/${promo.id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('promocodes', cleanPromo);
      return { success: true };
    }
  }

  public async deletePromoCode(id: string): Promise<{ success: boolean }> {
    this.promoCodes = this.promoCodes.filter(p => String(p.id) !== String(id));
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.deleteRecord('promocodes', id);
      return { success: true };
    }

    try {
      await deleteDoc(doc(db, 'promocodes', String(id)));
      this.mirrorDelete('promocodes', id);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `promocodes/${id}`, OperationType.DELETE);
      await googleSheetsBackupService.deleteRecord('promocodes', id);
      return { success: true };
    }
  }

  public async recordPromoUsage(code: string, userEmailOrId: string): Promise<boolean> {
    const cleanCode = code.trim().toUpperCase();
    const target = this.promoCodes.find(p => p.code === cleanCode);
    if (!target) return false;

    const updatedCount = (target.usageCount || 0) + 1;
    const usedBy = Array.isArray(target.usedByUsers) ? [...target.usedByUsers] : [];
    if (userEmailOrId && !usedBy.includes(userEmailOrId)) {
      usedBy.push(userEmailOrId);
    }

    const updated: PromoCode = cleanForFirestore({
      ...target,
      usageCount: updatedCount,
      usedByUsers: usedBy
    });

    this.promoCodes = upsertInArray(this.promoCodes, updated);
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('promocodes', updated);
      return true;
    }

    try {
      await setDoc(doc(db, 'promocodes', String(target.id)), updated, { merge: true });
      this.mirrorUpsert('promocodes', updated);
      return true;
    } catch (err) {
      await this.handleFirebaseFailure(err, `promocodes/${target.id}`, OperationType.UPDATE);
      await googleSheetsBackupService.upsertRecord('promocodes', updated);
      return true;
    }
  }

  // ==========================================
  // ADMIN INTERNAL CHAT & ONLINE PRESENCE
  // ==========================================
  public getAdminChats(): AdminChatMessage[] {
    return this.adminChats;
  }

  public async sendAdminChatMessage(
    msg: Omit<AdminChatMessage, 'id' | 'timestamp'> & { id?: string; timestamp?: string }
  ): Promise<{ success: boolean }> {
    const id = msg.id || 'AC-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6);
    const timestamp = msg.timestamp || new Date().toISOString();
    const newMsg: AdminChatMessage = cleanForFirestore({
      ...msg,
      id,
      timestamp,
      recipientId: msg.recipientId || 'all'
    });

    this.adminChats = upsertInArray(this.adminChats, newMsg).sort(
      (a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('admin_chats', newMsg);
      return { success: true };
    }

    try {
      await setDoc(doc(db, 'admin_chats', String(id)), newMsg);
      this.mirrorUpsert('admin_chats', newMsg);
      return { success: true };
    } catch (err) {
      await this.handleFirebaseFailure(err, `admin_chats/${id}`, OperationType.WRITE);
      await googleSheetsBackupService.upsertRecord('admin_chats', newMsg);
      return { success: true };
    }
  }

  public async reactToAdminChatMessage(messageId: string, adminId: string, emoji: '✅' | '❌'): Promise<void> {
    const targetMsg = this.adminChats.find(m => m.id === messageId);
    if (!targetMsg) return;
    const currentReactions = { ...(targetMsg.reactions || {}) };

    if (currentReactions[adminId] === emoji) {
      delete currentReactions[adminId];
    } else {
      currentReactions[adminId] = emoji;
    }

    const updatedMsg: AdminChatMessage = cleanForFirestore({ ...targetMsg, reactions: currentReactions });
    this.adminChats = upsertInArray(this.adminChats, updatedMsg).sort(
      (a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime()
    );
    this.saveCache();
    this.triggerLocalUpdate();

    if (this.isUsingSheetsPrimary()) {
      await googleSheetsBackupService.upsertRecord('admin_chats', updatedMsg);
      return;
    }

    try {
      await setDoc(doc(db, 'admin_chats', String(messageId)), { reactions: currentReactions }, { merge: true });
      this.mirrorUpsert('admin_chats', updatedMsg);
    } catch (err) {
      await this.handleFirebaseFailure(err, `admin_chats/${messageId}`, OperationType.UPDATE);
      await googleSheetsBackupService.upsertRecord('admin_chats', updatedMsg);
    }
  }

  public getAdminPresences(): Record<string, string> {
    return this.adminPresences;
  }

  public async updateAdminPresence(admin: { id?: string; username?: string; role?: string }): Promise<void> {
    const adminId = admin.id || admin.username || 'admin';
    const lastActive = new Date().toISOString();

    this.adminPresences[adminId] = lastActive;
    if (admin.username) {
      this.adminPresences[admin.username.toLowerCase()] = lastActive;
    }

    const payload = cleanForFirestore({
      adminId,
      username: admin.username || adminId,
      role: admin.role || 'Staff',
      lastActive
    });

    if (this.isUsingSheetsPrimary()) {
      googleSheetsBackupService.upsertRecord('admin_presences', payload).catch(() => {});
      return;
    }

    try {
      await setDoc(doc(db, 'admin_presences', String(adminId)), payload, { merge: true });
    } catch (err) {
      await this.handleFirebaseFailure(err, `admin_presences/${adminId}`, OperationType.UPDATE);
      googleSheetsBackupService.upsertRecord('admin_presences', payload).catch(() => {});
    }
  }
}

export const unikaDataService = UnikaDataService.getInstance();
