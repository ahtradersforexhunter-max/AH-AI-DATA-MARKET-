import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminSettings,
  AuditLogEntry,
  ChartLayout,
  ChartTemplate,
  CustomAiProviderSummary,
  JournalEntry,
  PriceAlert,
  TradeSignal,
  UserCustomStrategy,
  VipMember,
  VipMessage,
} from '../src/types/trading.ts';
import { getExnessIntegrationStatus } from './marketData.ts';
import { getPinConfiguredAt } from './auth.ts';

// Authoritative server-side runtime state persisted to .data/store.json (never fabricated demo data).
// Real signals, journal entries, alerts, VIP messages, and layouts created by users
// are shared across traders and synchronized with Firebase Firestore when signed in.

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

export interface CustomAiProviderRecord {
  id: string;
  name: string;
  protocol: 'openai' | 'anthropic' | 'gemini';
  baseUrl: string;
  modelId: string;
  apiKey: string;
  createdAt: string;
}

const tradeSignals: TradeSignal[] = [];
const journalEntries: JournalEntry[] = [];
const priceAlerts: PriceAlert[] = [];
const chartLayouts: ChartLayout[] = [];
const chartTemplates: ChartTemplate[] = [];
const vipMessages: VipMessage[] = [];
const vipMembers = new Map<string, VipMember>();
const auditLogs: AuditLogEntry[] = [];
const customAiProviders: CustomAiProviderRecord[] = [];
let activeCustomProviderId: string | null = null;
let userCustomStrategy: UserCustomStrategy | null = null;

let signalCounter = 1000;

const ALLOWED_GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-4-neon',
  'gemini-4-carbon',
];

const adminSettings: AdminSettings = {
  aiModel: 'gemini-4-hydrogen',
  aiThinkingLevel: 'MEDIUM',
  aiSystemNotes: '',
  autoVipOnJoin: true,
  pinConfiguredAt: getPinConfiguredAt(),
  exnessConfigured: getExnessIntegrationStatus().configured,
  exnessStatusMessage: getExnessIntegrationStatus().message,
};

function maskSecretKey(raw: string): string {
  const clean = raw.trim();
  if (clean.length <= 8) return '••••••••';
  return `${clean.slice(0, 4)}••••${clean.slice(-4)}`;
}

function loadPersistedStore(): void {
  try {
    if (!fs.existsSync(STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8')) as {
      signalCounter?: number;
      tradeSignals?: TradeSignal[];
      journalEntries?: JournalEntry[];
      priceAlerts?: PriceAlert[];
      chartLayouts?: ChartLayout[];
      chartTemplates?: ChartTemplate[];
      vipMessages?: VipMessage[];
      vipMembers?: Array<[string, VipMember]>;
      auditLogs?: AuditLogEntry[];
      customAiProviders?: CustomAiProviderRecord[];
      activeCustomProviderId?: string | null;
      userCustomStrategy?: UserCustomStrategy | null;
      adminSettings?: Partial<Pick<AdminSettings, 'aiModel' | 'aiThinkingLevel' | 'aiSystemNotes' | 'autoVipOnJoin'>>;
    };
    if (typeof raw.signalCounter === 'number' && raw.signalCounter >= 1000) {
      signalCounter = raw.signalCounter;
    }
    if (Array.isArray(raw.tradeSignals)) tradeSignals.push(...raw.tradeSignals.filter((s) => s && s.id));
    if (Array.isArray(raw.journalEntries)) journalEntries.push(...raw.journalEntries);
    if (Array.isArray(raw.priceAlerts)) priceAlerts.push(...raw.priceAlerts);
    if (Array.isArray(raw.chartLayouts)) chartLayouts.push(...raw.chartLayouts);
    if (Array.isArray(raw.chartTemplates)) chartTemplates.push(...raw.chartTemplates);
    if (Array.isArray(raw.vipMessages)) vipMessages.push(...raw.vipMessages);
    if (Array.isArray(raw.auditLogs)) auditLogs.push(...raw.auditLogs.slice(0, 250));
    if (Array.isArray(raw.customAiProviders)) {
      customAiProviders.push(...raw.customAiProviders.filter((p) => p && p.id && p.apiKey));
    }
    if (typeof raw.activeCustomProviderId === 'string' || raw.activeCustomProviderId === null) {
      activeCustomProviderId = raw.activeCustomProviderId;
    }
    if (raw.userCustomStrategy && typeof raw.userCustomStrategy.rules === 'string' && raw.userCustomStrategy.rules.trim()) {
      userCustomStrategy = raw.userCustomStrategy;
    }
    if (Array.isArray(raw.vipMembers)) {
      for (const [k, v] of raw.vipMembers) {
        if (k && v) vipMembers.set(k, v);
      }
    }
    if (raw.adminSettings) {
      if (raw.adminSettings.aiModel && ALLOWED_GEMINI_MODELS.includes(raw.adminSettings.aiModel)) {
        adminSettings.aiModel = raw.adminSettings.aiModel;
      }
      if (raw.adminSettings.aiThinkingLevel && ['LOW', 'MEDIUM', 'HIGH'].includes(raw.adminSettings.aiThinkingLevel)) {
        adminSettings.aiThinkingLevel = raw.adminSettings.aiThinkingLevel;
      }
      if (typeof raw.adminSettings.aiSystemNotes === 'string') {
        adminSettings.aiSystemNotes = raw.adminSettings.aiSystemNotes;
      }
      if (typeof raw.adminSettings.autoVipOnJoin === 'boolean') {
        adminSettings.autoVipOnJoin = raw.adminSettings.autoVipOnJoin;
      }
    }
  } catch {
    // Start cleanly if persisted store is unreadable
  }
}

function buildStorePayloadJson(): string {
  return JSON.stringify({
    signalCounter,
    tradeSignals: tradeSignals.slice(0, 250),
    journalEntries: journalEntries.slice(0, 500),
    priceAlerts: priceAlerts.slice(0, 200),
    chartLayouts: chartLayouts.slice(0, 100),
    chartTemplates: chartTemplates.slice(0, 50),
    vipMessages: vipMessages.slice(-300),
    vipMembers: Array.from(vipMembers.entries()),
    auditLogs: auditLogs.slice(0, 250),
    customAiProviders: customAiProviders.slice(0, 25),
    activeCustomProviderId,
    userCustomStrategy,
    adminSettings: {
      aiModel: adminSettings.aiModel,
      aiThinkingLevel: adminSettings.aiThinkingLevel,
      aiSystemNotes: adminSettings.aiSystemNotes,
      autoVipOnJoin: adminSettings.autoVipOnJoin,
    },
  });
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let persistWriting = false;
let persistDirty = false;

async function writeStoreAtomically(): Promise<void> {
  if (persistWriting) {
    persistDirty = true;
    return;
  }
  persistWriting = true;
  try {
    do {
      persistDirty = false;
      await fs.promises.mkdir(DATA_DIR, { recursive: true });
      const tmpPath = `${STORE_PATH}.tmp`;
      await fs.promises.writeFile(tmpPath, buildStorePayloadJson(), 'utf8');
      await fs.promises.rename(tmpPath, STORE_PATH);
    } while (persistDirty);
  } catch {
    // Non-fatal persistence error
  } finally {
    persistWriting = false;
  }
}

export function flushStoreSync(): void {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, buildStorePayloadJson(), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  } catch {
    // Non-fatal persistence error on shutdown
  }
}

function schedulePersist(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    void writeStoreAtomically();
  }, 400);
}

loadPersistedStore();

export function listCustomAiProviderSummaries(): CustomAiProviderSummary[] {
  return customAiProviders.map((p) => ({
    id: p.id,
    name: p.name,
    protocol: p.protocol,
    baseUrl: p.baseUrl,
    modelId: p.modelId,
    keyMasked: maskSecretKey(p.apiKey),
    active: activeCustomProviderId === p.id,
    createdAt: p.createdAt,
  }));
}

export function getActiveCustomAiProvider(): CustomAiProviderRecord | null {
  if (!activeCustomProviderId) return null;
  return customAiProviders.find((p) => p.id === activeCustomProviderId) || null;
}

export function getCustomAiProviderById(providerId: string): CustomAiProviderRecord | null {
  return customAiProviders.find((p) => p.id === providerId) || null;
}

export function addCustomAiProvider(input: {
  name: string;
  protocol: 'openai' | 'anthropic' | 'gemini';
  baseUrl: string;
  modelId: string;
  apiKey: string;
  activate?: boolean;
}): CustomAiProviderSummary {
  const created: CustomAiProviderRecord = {
    id: crypto.randomUUID(),
    name: input.name.trim().slice(0, 60),
    protocol: input.protocol,
    baseUrl: input.baseUrl.trim().slice(0, 240),
    modelId: input.modelId.trim().slice(0, 100),
    apiKey: input.apiKey.trim(),
    createdAt: new Date().toISOString(),
  };
  customAiProviders.unshift(created);
  if (input.activate !== false) {
    activeCustomProviderId = created.id;
  }
  schedulePersist();
  return {
    id: created.id,
    name: created.name,
    protocol: created.protocol,
    baseUrl: created.baseUrl,
    modelId: created.modelId,
    keyMasked: maskSecretKey(created.apiKey),
    active: activeCustomProviderId === created.id,
    createdAt: created.createdAt,
  };
}

export function setActiveCustomAiProvider(providerId: string | null): boolean {
  if (providerId === null || providerId === 'builtin-gemini') {
    activeCustomProviderId = null;
    schedulePersist();
    return true;
  }
  const found = customAiProviders.find((p) => p.id === providerId);
  if (!found) return false;
  activeCustomProviderId = found.id;
  schedulePersist();
  return true;
}

export function deleteCustomAiProvider(providerId: string): boolean {
  const idx = customAiProviders.findIndex((p) => p.id === providerId);
  if (idx === -1) return false;
  customAiProviders.splice(idx, 1);
  if (activeCustomProviderId === providerId) {
    activeCustomProviderId = null;
  }
  schedulePersist();
  return true;
}

export function getUserCustomStrategy(): UserCustomStrategy | null {
  return userCustomStrategy ? { ...userCustomStrategy } : null;
}

export function saveUserCustomStrategy(input: {
  name?: string;
  rules: string;
  appliedToChart?: boolean;
}): UserCustomStrategy {
  const cleanRules = input.rules.trim().slice(0, 2000);
  const cleanName = (input.name || 'My Custom Strategy').trim().slice(0, 80) || 'My Custom Strategy';
  const next: UserCustomStrategy = {
    id: crypto.randomUUID(),
    name: cleanName,
    rules: cleanRules,
    appliedToChart: input.appliedToChart !== false,
    updatedAt: new Date().toISOString(),
  };
  userCustomStrategy = next;
  schedulePersist();
  return { ...next };
}

export function deleteUserCustomStrategy(): boolean {
  const had = Boolean(userCustomStrategy);
  userCustomStrategy = null;
  schedulePersist();
  return had;
}

export function getAdminSettings(): AdminSettings {
  const exness = getExnessIntegrationStatus();
  adminSettings.pinConfiguredAt = getPinConfiguredAt();
  adminSettings.exnessConfigured = exness.configured;
  adminSettings.exnessStatusMessage = exness.message;
  return {
    ...adminSettings,
    activeCustomProviderId,
    customProviders: listCustomAiProviderSummaries(),
  };
}

export function updateAdminSettings(patch: Partial<Pick<AdminSettings, 'aiModel' | 'aiThinkingLevel' | 'aiSystemNotes' | 'autoVipOnJoin'>>): AdminSettings {
  if (patch.aiModel && ALLOWED_GEMINI_MODELS.includes(patch.aiModel)) {
    adminSettings.aiModel = patch.aiModel;
  }
  if (patch.aiThinkingLevel && ['LOW', 'MEDIUM', 'HIGH'].includes(patch.aiThinkingLevel)) {
    adminSettings.aiThinkingLevel = patch.aiThinkingLevel;
  }
  if (typeof patch.aiSystemNotes === 'string') {
    adminSettings.aiSystemNotes = patch.aiSystemNotes.slice(0, 600);
  }
  if (typeof patch.autoVipOnJoin === 'boolean') {
    adminSettings.autoVipOnJoin = patch.autoVipOnJoin;
  }
  schedulePersist();
  return getAdminSettings();
}

export function addAuditLog(actor: string, action: string, target: string, details: string): AuditLogEntry {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    actor,
    action,
    target,
    details,
    createdAt: new Date().toISOString(),
  };
  auditLogs.unshift(entry);
  if (auditLogs.length > 250) auditLogs.pop();
  schedulePersist();
  return entry;
}

export function listAuditLogs(): AuditLogEntry[] {
  return [...auditLogs];
}

export function createSavedSignal(
  payload: Omit<TradeSignal, 'id' | 'tradeCode' | 'version' | 'createdAt' | 'updatedAt'>
): TradeSignal {
  signalCounter += 1;
  const now = new Date().toISOString();
  const signal: TradeSignal = {
    ...payload,
    id: crypto.randomUUID(),
    tradeCode: `AH-TRD-${signalCounter}`,
    version: 1,
    createdAt: now,
    updatedAt: now,
    saved: true,
  };
  tradeSignals.unshift(signal);
  schedulePersist();
  return signal;
}

export function listSignals(): TradeSignal[] {
  return [...tradeSignals];
}

export function getSignalById(id: string): TradeSignal | undefined {
  return tradeSignals.find((s) => s.id === id);
}

export function findActiveSignalForSetup(symbol: string, timeframe?: string): TradeSignal | undefined {
  const cleanSym = symbol.toUpperCase();
  return tradeSignals.find(
    (s) =>
      s.symbol === cleanSym &&
      (!timeframe || s.timeframe === timeframe) &&
      s.direction !== 'NO_TRADE' &&
      (s.status === 'ACTIVE' || s.status === 'TP1_HIT' || s.status === 'TP2_HIT')
  );
}

export function getLastSignalForSetup(symbol: string, timeframe?: string): TradeSignal | undefined {
  const cleanSym = symbol.toUpperCase();
  return tradeSignals.find((s) => s.symbol === cleanSym && (!timeframe || s.timeframe === timeframe));
}

export function updateSignal(id: string, patch: Partial<TradeSignal>): TradeSignal | null {
  const idx = tradeSignals.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  const current = tradeSignals[idx];
  const next: TradeSignal = {
    ...current,
    ...patch,
    version: current.version + 1,
    updatedAt: new Date().toISOString(),
  };
  tradeSignals[idx] = next;
  schedulePersist();
  return next;
}

export function hasJournalForSignal(signalId: string): boolean {
  return journalEntries.some((j) => j.signalId === signalId);
}

export function findJournalBySignalId(signalId: string): JournalEntry | undefined {
  return journalEntries.find((j) => j.signalId === signalId);
}

export function listJournalEntries(): JournalEntry[] {
  return [...journalEntries];
}

export function addJournalEntry(entry: Omit<JournalEntry, 'id' | 'createdAt'>): JournalEntry {
  const item: JournalEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  journalEntries.unshift(item);
  schedulePersist();
  return item;
}

export function updateJournalEntry(id: string, patch: Partial<JournalEntry>): JournalEntry | null {
  const idx = journalEntries.findIndex((j) => j.id === id);
  if (idx === -1) return null;
  journalEntries[idx] = { ...journalEntries[idx], ...patch };
  schedulePersist();
  return journalEntries[idx];
}

export function deleteJournalEntry(id: string): boolean {
  const idx = journalEntries.findIndex((j) => j.id === id);
  if (idx === -1) return false;
  journalEntries.splice(idx, 1);
  schedulePersist();
  return true;
}

export function listPriceAlerts(): PriceAlert[] {
  return [...priceAlerts];
}

export function addPriceAlert(alert: Omit<PriceAlert, 'id' | 'status' | 'createdAt'>): PriceAlert {
  const item: PriceAlert = {
    ...alert,
    id: crypto.randomUUID(),
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
  };
  priceAlerts.unshift(item);
  schedulePersist();
  return item;
}

export function updatePriceAlert(id: string, patch: Partial<PriceAlert>): PriceAlert | null {
  const idx = priceAlerts.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  priceAlerts[idx] = { ...priceAlerts[idx], ...patch };
  schedulePersist();
  return priceAlerts[idx];
}

export function deletePriceAlert(id: string): boolean {
  const idx = priceAlerts.findIndex((a) => a.id === id);
  if (idx === -1) return false;
  priceAlerts.splice(idx, 1);
  schedulePersist();
  return true;
}

export function listChartLayouts(): ChartLayout[] {
  return [...chartLayouts];
}

export function saveChartLayout(layout: Omit<ChartLayout, 'id' | 'updatedAt'>): ChartLayout {
  const existingIdx = chartLayouts.findIndex((l) => l.name.toLowerCase() === layout.name.toLowerCase());
  const now = new Date().toISOString();
  if (existingIdx !== -1) {
    chartLayouts[existingIdx] = { ...chartLayouts[existingIdx], ...layout, updatedAt: now };
    schedulePersist();
    return chartLayouts[existingIdx];
  }
  const created: ChartLayout = {
    ...layout,
    id: crypto.randomUUID(),
    updatedAt: now,
  };
  chartLayouts.unshift(created);
  schedulePersist();
  return created;
}

export function deleteChartLayout(id: string): boolean {
  const idx = chartLayouts.findIndex((l) => l.id === id);
  if (idx === -1) return false;
  chartLayouts.splice(idx, 1);
  schedulePersist();
  return true;
}

export function listChartTemplates(): ChartTemplate[] {
  return [...chartTemplates];
}

export function saveChartTemplate(tpl: Omit<ChartTemplate, 'id' | 'updatedAt'>): ChartTemplate {
  const existingIdx = chartTemplates.findIndex((t) => t.name.toLowerCase() === tpl.name.toLowerCase());
  const now = new Date().toISOString();
  if (existingIdx !== -1) {
    chartTemplates[existingIdx] = { ...chartTemplates[existingIdx], ...tpl, updatedAt: now };
    schedulePersist();
    return chartTemplates[existingIdx];
  }
  const created: ChartTemplate = {
    ...tpl,
    id: crypto.randomUUID(),
    updatedAt: now,
  };
  chartTemplates.unshift(created);
  schedulePersist();
  return created;
}

export function deleteChartTemplate(id: string): boolean {
  const idx = chartTemplates.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  chartTemplates.splice(idx, 1);
  schedulePersist();
  return true;
}

export function getOrCreateVipMember(id: string, displayName: string, email?: string): VipMember {
  const existing = vipMembers.get(id);
  if (existing) {
    if (displayName && existing.displayName !== displayName) existing.displayName = displayName;
    if (email && !existing.email) existing.email = email;
    // Check expiration
    if (existing.status === 'active' && existing.expiresAt && new Date(existing.expiresAt).getTime() < Date.now()) {
      existing.status = 'expired';
    }
    return existing;
  }
  const created: VipMember = {
    id,
    displayName,
    email,
    plan: 'FREE',
    status: 'none',
    amountUsd: 0,
    joinedAt: new Date().toISOString(),
  };
  vipMembers.set(id, created);
  schedulePersist();
  return created;
}

export function listVipMembers(): VipMember[] {
  return Array.from(vipMembers.values());
}

export function updateVipMember(id: string, patch: Partial<VipMember>): VipMember | null {
  const m = vipMembers.get(id);
  if (!m) return null;
  const updated = { ...m, ...patch };
  vipMembers.set(id, updated);
  schedulePersist();
  return updated;
}

export function removeVipMember(id: string): boolean {
  const ok = vipMembers.delete(id);
  if (ok) schedulePersist();
  return ok;
}

export function listVipMessages(): VipMessage[] {
  return [...vipMessages];
}

export function addVipMessage(msg: Omit<VipMessage, 'id' | 'pinned' | 'reactions' | 'createdAt'>): VipMessage {
  const item: VipMessage = {
    ...msg,
    id: crypto.randomUUID(),
    pinned: false,
    reactions: {},
    createdAt: new Date().toISOString(),
  };
  vipMessages.push(item);
  if (vipMessages.length > 300) vipMessages.shift();
  schedulePersist();
  return item;
}

export function toggleVipReaction(messageId: string, emoji: string, userId: string): VipMessage | null {
  const msg = vipMessages.find((m) => m.id === messageId);
  if (!msg) return null;
  const list = msg.reactions[emoji] || [];
  if (list.includes(userId)) {
    msg.reactions[emoji] = list.filter((u) => u !== userId);
    if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
  } else {
    msg.reactions[emoji] = [...list, userId];
  }
  schedulePersist();
  return msg;
}

export function toggleVipPin(messageId: string): VipMessage | null {
  const msg = vipMessages.find((m) => m.id === messageId);
  if (!msg) return null;
  msg.pinned = !msg.pinned;
  schedulePersist();
  return msg;
}

export function deleteVipMessage(messageId: string): boolean {
  const idx = vipMessages.findIndex((m) => m.id === messageId);
  if (idx === -1) return false;
  vipMessages.splice(idx, 1);
  schedulePersist();
  return true;
}
