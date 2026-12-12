export type AssetCategory = 'GOLD' | 'FOREX' | 'CRYPTO' | 'INDEX';

export type Timeframe =
  | '1m'
  | '3m'
  | '5m'
  | '15m'
  | '30m'
  | '1H'
  | '2H'
  | '4H'
  | '1D'
  | '1W'
  | '1M';

export type TradeDirection = 'LONG' | 'SHORT' | 'NO_TRADE';

export type SignalStatus =
  | 'ACTIVE'
  | 'TP1_HIT'
  | 'TP2_HIT'
  | 'TP3_HIT'
  | 'SL_HIT'
  | 'INVALIDATED'
  | 'CLOSED';

export type FeedStatus = 'LIVE' | 'DELAYED' | 'DISCONNECTED';

export interface MarketInstrument {
  symbol: string;
  name: string;
  category: AssetCategory;
  decimals: number;
  contractSize: number;
  pipSize: number;
  providerLabel: string;
}

export interface Candle {
  time: number; // Unix seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketQuote {
  symbol: string;
  price: number;
  bid: number;
  ask: number;
  spread?: number;
  change24hPct: number;
  high24h: number;
  low24h: number;
  timestamp: string;
  source: string;
  connectionStatus: 'CONNECTED' | 'DEGRADED' | 'DISCONNECTED';
  marketStatus?: FeedStatus;
  latencyMs?: number;
  exnessStatus: string;
}

export interface MarketTick {
  symbol: string;
  price: number;
  bid: number;
  ask: number;
  volume?: number;
  change24hPct: number;
  timestamp: string;
  tradeTimeMs?: number;
  serverTimeMs?: number;
  latencyMs?: number;
  marketStatus?: FeedStatus;
  source: string;
}

export interface LiveCandleUpdate {
  symbol: string;
  timeframe: Timeframe;
  candle: Candle;
  serverTimeMs: number;
}

export type ConfirmationStatus =
  | 'CONFIRMED BUY'
  | 'CONFIRMED SELL'
  | 'WAITING FOR CANDLE CLOSE'
  | 'NO_TRADE';

export interface ClosedCandleConfirmation {
  entryCandleTimeUnix: number;
  entryCandleTimePKT: string;
  candleClosingPrice: number;
  confirmationType: string;
  confirmationDirection: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  isClosedConfirmed: boolean;
  formingBarPending: boolean;
  formingBarClosesAtPKT: string;
  secondsUntilCandleClose: number;
  precisionTimeframe: '1m' | '5m';
  precisionSwingLow: number;
  precisionSwingHigh: number;
  atrBuffer: number;
  spreadBuffer: number;
  suggestedBuySL: number;
  suggestedSellSL: number;
  slTooWide: boolean;
  invalidationReasonBuy: string;
  invalidationReasonSell: string;
}

export interface TradeManagementState {
  effectiveStopLoss: number;
  breakEvenActive: boolean;
  trailingStopEnabled: boolean;
  partialProfitPlan: string;
  managementNote: string;
  lastEvaluatedPrice?: number;
}

export interface SmcZoneBox {
  type: 'BULLISH' | 'BEARISH';
  low: number;
  high: number;
  startTime: number;
  endTime?: number;
  label?: string;
}

export interface StructureEventPoint {
  type: 'BOS' | 'CHOCH' | 'SWEEP';
  direction: 'BULLISH' | 'BEARISH';
  price: number;
  time: number;
  label: string;
}

export interface DetectedTrendline {
  direction: 'BULLISH' | 'BEARISH';
  p1: { time: number; price: number };
  p2: { time: number; price: number };
  label: string;
}

export interface DetectedFibSetup {
  direction: 'BULLISH' | 'BEARISH';
  start: { time: number; price: number };
  end: { time: number; price: number };
  goldenPocketLow: number;
  goldenPocketHigh: number;
}

export interface DetectedPatternItem {
  id: string;
  patternName: string;
  category: 'ICT' | 'SMC' | 'PRICE_ACTION' | 'CANDLESTICK' | 'INDICATOR';
  timeframe: Timeframe;
  priceLocation: string;
  detectionTimestamp: string;
  confirmationStatus: 'CONFIRMED' | 'POSSIBLE';
  reason: string;
  invalidationCondition: string;
}

export interface InstitutionalMethodologies {
  wyckoffPhase: string;
  volumeProfile: {
    poc: number;
    vah: number;
    val: number;
    vsaSignal: string;
  };
  auctionMarketTheory: string;
  elliottWave: string;
  harmonicPattern: string;
  intermarketCorrelation: string;
  marketRegime: {
    regime: 'STRONG_TREND' | 'TRENDING' | 'RANGING';
    adx14: number;
    detail: string;
  };
  volatilityAnalysis: {
    atrPct: number;
    bbWidthPct: number;
    regime: 'SQUEEZE' | 'NORMAL' | 'HIGH_VOLATILITY';
  };
  divergences: string[];
  vwap: number | null;
  sessionLevels: {
    pdh: number | null;
    pdl: number | null;
    pwh: number | null;
    pwl: number | null;
    pmh: number | null;
    pml: number | null;
    londonHigh: number | null;
    londonLow: number | null;
    nyHigh: number | null;
    nyLow: number | null;
  };
  newsRisk: {
    hasHighImpactRisk: boolean;
    warning: string;
    upcomingEvents: string[];
  };
  spreadCheck: string;
  historicalPatternMatch: string;
}

export interface ConfluenceBreakdown {
  decision: 'BUY' | 'SELL' | 'WAIT';
  bullishScore: number;
  bearishScore: number;
  confidenceScore: number;
  selectedMethodology: string;
  confirmingFactors: string[];
  conflictingFactors: string[];
  detectedConcepts: string[];
  setupQualityRank: 'A+' | 'A' | 'B' | 'WAIT';
}

export interface SmcPlaybookTelemetry {
  emaAlignment: 'GOLDEN_BULLISH' | 'GOLDEN_BEARISH' | 'MIXED';
  emaAlignmentDetail: string;
  htfSuperZone: string | null;
  idmLevel: number | null;
  idmSwept: boolean;
  idmDetail: string;
  displacementConfirmed: boolean;
  obFvgOverlapZone: {
    low: number;
    high: number;
    meanThreshold: number;
    direction: 'BULLISH' | 'BEARISH';
  } | null;
  oteZone: {
    direction: 'BULLISH' | 'BEARISH';
    legLow: number;
    legHigh: number;
    pullbackPct: number;
    low62: number;
    sweet705: number;
    high79: number;
    invalidation90: number;
    tp1EndOfLeg: number;
    tp2Ext127: number;
    tp3Ext162: number;
    inOteBand: boolean;
  } | null;
  volumeConfirm: {
    sweepVolumeSpike: boolean;
    chochVolumeRatio: number | null;
    chochVolumeConfirmed: boolean;
    pullbackVolumeCooling: boolean;
    detail: string;
  };
  macdShift: 'BULLISH_SHIFT' | 'BEARISH_SHIFT' | 'NEUTRAL';
  macdShiftDetail: string;
  killzoneStatus: {
    active: boolean;
    sessionName:
      | 'LONDON_OPEN'
      | 'NY_OPEN'
      | 'ASIA_SESSION'
      | 'ROLLOVER_AVOID'
      | 'FRIDAY_LATE_AVOID'
      | 'OFF_SESSION';
    judasSwingWindow: boolean;
    warning: string;
  };
  timeframePlaybook: {
    timeframe: Timeframe;
    biasSource: string;
    zoneSource: string;
    slBufferRule: string;
    minRR: number;
    maxTradesRule: string;
    timeStopRule: string;
    managementRule: string;
  };
  preTradeChecklist: Array<{
    label: string;
    passed: boolean;
    detail: string;
  }>;
}

export interface TechnicalSnapshot {
  symbol: string;
  timeframe: Timeframe;
  price: number;
  ema20: number | null;
  ema50: number | null;
  ema100: number | null;
  ema200: number | null;
  ema500: number | null;
  rsi14: number | null;
  macd: {
    line: number | null;
    signal: number | null;
    histogram: number | null;
  };
  atr14: number | null;
  volumeRatio: number | null;
  structure: {
    trend: 'BULLISH' | 'BEARISH' | 'RANGING';
    bos: string;
    choch: string;
    fvgZones: string[];
    fvgBoxes?: SmcZoneBox[];
    ifvgZones?: string[];
    ifvgBoxes?: SmcZoneBox[];
    orderBlocks?: string[];
    orderBlockBoxes?: SmcZoneBox[];
    breakerBlocks?: string[];
    breakerBlockBoxes?: SmcZoneBox[];
    mitigationBlocks?: string[];
    mitigationBlockBoxes?: SmcZoneBox[];
    supplyZones?: SmcZoneBox[];
    demandZones?: SmcZoneBox[];
    equalHighs?: number[];
    equalLows?: number[];
    structureEvents?: StructureEventPoint[];
    trendlines?: DetectedTrendline[];
    fibSetup?: DetectedFibSetup | null;
    dealingRange?: {
      high: number;
      low: number;
      equilibrium: number;
      startTime?: number;
      zone: 'DISCOUNT' | 'PREMIUM' | 'EQUILIBRIUM';
    };
    recentCandlesSummary?: string[];
    buyLiquidity?: number;
    sellLiquidity?: number;
    liquidityLevels: string[];
    supportLevels: number[];
    resistanceLevels: number[];
    majorSupportLevels?: number[];
    minorSupportLevels?: number[];
    majorResistanceLevels?: number[];
    minorResistanceLevels?: number[];
    breakoutLevel?: number | null;
    retestLevel?: number | null;
    candlePatterns: string[];
    detectedPatterns?: DetectedPatternItem[];
    confidenceScore?: number;
    aiBias?: string;
  };
  mtfAlignment: {
    tf15m: string;
    tf1h: string;
    tf4h: string;
    tf1d?: string;
  };
  methodologies?: InstitutionalMethodologies;
  confluence?: ConfluenceBreakdown;
  smcPlaybook?: SmcPlaybookTelemetry;
  closedCandleConfirmation?: ClosedCandleConfirmation;
  masterStrategies?: {
    ema8?: number | null;
    ema9?: number | null;
    ema13?: number | null;
    ema21?: number | null;
    ema8_13Cross?: 'BULLISH_CROSS' | 'BEARISH_CROSS' | 'NEUTRAL';
    ema9_21Cross?: 'BULLISH_CROSS' | 'BEARISH_CROSS' | 'NEUTRAL';
    emaPullbackRetest?: string;
    pivots?: {
      pp: number;
      r1: number;
      r2: number;
      s1: number;
      s2: number;
    };
    bollinger?: {
      upper: number;
      middle: number;
      lower: number;
      state: 'SQUEEZE' | 'UPPER_BOUNCE' | 'LOWER_BOUNCE' | 'EXPANSION' | 'MID_RANGE';
    };
    vwapBands?: {
      vwap: number;
      upper1: number;
      lower1: number;
      upper2: number;
      lower2: number;
    } | null;
    chartPattern?: string;
    candlePsychology?: string[];
    nyKillzone?: string;
    structuralRRPlan?: {
      direction: 'LONG' | 'SHORT';
      zoneType: 'RESISTANCE_SELL' | 'SUPPORT_BUY';
      entry: number;
      stopLoss: number;
      tp1: number;
      tp2: number;
      tp3: number;
      riskReward: number;
      reason: string;
    };
    bbma?: {
      lwma5High: number | null;
      lwma10High: number | null;
      lwma5Low: number | null;
      lwma10Low: number | null;
      ema50: number | null;
      dailyMa50Bias: 'UPTREND_ABOVE_MA50' | 'DOWNTREND_BELOW_MA50' | 'NEUTRAL';
      bbTop: number;
      bbMid: number;
      bbLow: number;
      bbmaTrend: 'UPTREND' | 'DOWNTREND' | 'SIDEWAYS';
      activeSignal: 'EXTREME_BUY' | 'EXTREME_SELL' | 'MHV_BUY' | 'MHV_SELL' | 'CSDC_BUY' | 'CSDC_SELL' | 'CSM_BUY' | 'CSM_SELL' | 'REENTRY_BUY' | 'REENTRY_SELL' | 'WAIT';
      reentryStrength: 'MOST_POWERFUL_MA5_10_MIDBB_MA50' | 'POWERFUL_MA5_10_MIDBB' | 'STANDARD_MA5_10' | 'NONE';
      reeMtfCascade: string;
      summary: string;
    };
  };
  source: string;
  timestamp: string;
}

export interface TradeSignal {
  id: string;
  tradeCode: string;
  version: number;
  symbol: string;
  direction: TradeDirection;
  timeframe: Timeframe;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tp3: number;
  riskReward: number;
  status: SignalStatus;
  analysisSummary: string;
  evidence: string[];
  invalidationCondition: string;
  dataSource: string;
  marketTimestamp: string;
  createdAt: string;
  updatedAt: string;
  saved?: boolean;
  confirmationStatus?: ConfirmationStatus;
  entryCandleTime?: string;
  candleClosingPrice?: number;
  candleConfirmationType?: string;
  slDistanceText?: string;
  entryTimeframe?: string;
  higherTimeframeBias?: string;
  reasonForEntry?: string;
  reasonForStopLoss?: string;
  confidenceScore?: number;
  breakerBlocks?: string[];
  mitigationBlocks?: string[];
  ifvgZones?: string[];
  selectedMethodology?: string;
  conflictingFactors?: string[];
  detectedConcepts?: string[];
  management?: TradeManagementState;
  previousSignalAnalysis?: string;
  invalidationReasonSummary?: string;
  slApologyMessage?: string;
  outcomeLoggedAt?: string;
  strategyId?: string;
  strategyName?: string;
  detectedPatterns?: DetectedPatternItem[];
}

export type ChartDisplayMode = 'candles' | 'line' | 'candles_line';

export type ChartDrawingType =
  // 2. Trend Line Tools
  | 'trendline'
  | 'info_line'
  | 'extended'
  | 'trend_angle'
  | 'horizontal'
  | 'horizontal_ray'
  | 'vertical'
  | 'cross_line'
  | 'ray'
  | 'arrow'
  // 3. Channels
  | 'channel'
  | 'regression_trend'
  | 'flat_top_bottom'
  | 'disjoint_channel'
  // 4. Pitchforks
  | 'pitchfork'
  | 'schiff_pitchfork'
  | 'modified_schiff_pitchfork'
  | 'inside_pitchfork'
  // 5. Gann and Fibonacci Tools
  | 'fibonacci'
  | 'fib_extension'
  | 'fib_channel'
  | 'fib_timezone'
  | 'gann_box'
  | 'gann_fan'
  // 6. Patterns
  | 'xabcd_pattern'
  | 'abcd_pattern'
  | 'head_and_shoulders'
  | 'elliott_impulse'
  | 'elliott_correction'
  // 7. Geometric Shapes
  | 'rectangle'
  | 'rotated_rectangle'
  | 'path'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'polyline'
  // 8. Annotation Tools
  | 'text'
  | 'anchored_text'
  | 'note'
  | 'callout'
  | 'price_note'
  | 'signpost'
  | 'price_label'
  | 'arrow_marker'
  // 9. Measurement & Risk/Reward Tools
  | 'price_range'
  | 'date_range'
  | 'date_price_range'
  | 'long_pos'
  | 'short_pos'
  | 'rr_tool'
  | 'entry_sl_tp'
  | 'sl_tool'
  | 'tp_tool'
  // 10. Icons
  | 'icon_arrow'
  | 'icon_shape'
  | 'icon_emoji'
  | 'icon_sticker'
  // 11. Price Action & Freehand Tools
  | 'sr_zone'
  | 'brush'
  | 'highlighter'
  | 'measure'
  // 12. ICT Institutional Tools
  | 'ict_fvg'
  | 'ict_ifvg'
  | 'ict_bull_ob'
  | 'ict_bear_ob'
  | 'ict_breaker'
  | 'ict_mitigation'
  | 'ict_bpr'
  | 'ict_liquidity_zone'
  | 'ict_bsl'
  | 'ict_ssl'
  | 'ict_eqh'
  | 'ict_eql'
  | 'ict_premium_discount'
  | 'ict_pdh'
  | 'ict_pdl'
  | 'ict_pwh'
  | 'ict_pwl'
  | 'ict_asia_hl'
  | 'ict_london_hl'
  | 'ict_ny_hl'
  // 13. Smart Money Concepts (SMC) Tools
  | 'smc_bos'
  | 'smc_choch'
  | 'smc_mss'
  | 'smc_swing_high'
  | 'smc_swing_low'
  | 'smc_internal'
  | 'smc_external'
  | 'smc_supply'
  | 'smc_demand'
  | 'smc_inducement'
  | 'smc_displacement'
  | 'smc_sweep';

export type AiDrawingCategory =
  | 'sr'
  | 'supply_demand'
  | 'order_blocks'
  | 'fvg'
  | 'liquidity'
  | 'bos_choch'
  | 'trendlines'
  | 'fibonacci'
  | 'ai_trade';

export interface ChartDrawing {
  id: string;
  symbol?: string;
  type: ChartDrawingType;
  points: Array<{ time: number; price: number }>;
  startTime?: number;
  endTime?: number;
  startPrice?: number;
  endPrice?: number;
  color: string;
  label?: string;
  iconSymbol?: string;
  fontSize?: number;
  thickness?: number;
  lineStyle?: 'solid' | 'dashed' | 'dotted';
  fillOpacity?: number;
  extendLeft?: boolean;
  extendRight?: boolean;
  locked?: boolean;
  hidden?: boolean;
  isAiGenerated?: boolean;
  aiCategory?: AiDrawingCategory;
  side?: 'LONG' | 'SHORT';
  tp1?: number;
  tp2?: number;
  tp3?: number;
  slEntryPrice?: number;
  slRefPrice?: number;
  structureState?: 'CONFIRMED' | 'POSSIBLE';
  notes?: string;
  timeframe?: Timeframe;
  createdAt?: string;
  riskPct?: number;
  accountBalance?: number;
}

export interface ChartLayersState {
  supportResistance: boolean;
  supplyDemand: boolean;
  orderBlocks: boolean;
  fvgIfvg: boolean;
  liquidity: boolean;
  bosChoch: boolean;
  trendlines: boolean;
  fibonacci: boolean;
  aiTradeLevels: boolean;
  indicators: boolean;
  volume: boolean;
}

export interface ChartIndicatorsState {
  ema8: boolean;
  ema13: boolean;
  ema20: boolean;
  ema50: boolean;
  ema100: boolean;
  ema200: boolean;
  ema500: boolean;
  rsi: boolean;
  macd: boolean;
  bollinger: boolean;
  atr: boolean;
  supertrend: boolean;
  vwap: boolean;
  volume: boolean;
}

export interface IndicatorSettingsConfig {
  ema8Period: number;
  ema13Period: number;
  ema20Period: number;
  ema50Period: number;
  ema100Period: number;
  ema200Period: number;
  ema500Period: number;
  rsiPeriod: number;
  rsiOverbought: number;
  rsiOversold: number;
  macdFast: number;
  macdSlow: number;
  macdSignal: number;
  bbPeriod: number;
  bbStdDev: number;
  atrPeriod: number;
  atrSlMult: number;
  atrTpMult: number;
  supertrendPeriod: number;
  supertrendMult: number;
  volumeSmaPeriod: number;
}

export interface ChartSettingsConfig {
  showGrid: boolean;
  showOrderBlocks: boolean;
  showFvg: boolean;
  showLiquidity: boolean;
  showSupportResistance: boolean;
  showSupplyDemand: boolean;
  showBosChoch: boolean;
  showTrendlines: boolean;
  showFibonacci: boolean;
  showSignals: boolean;
  clockFormat12h: boolean;
  soundAlerts: boolean;
  nativeNotifications: boolean;
}

export interface ChartLayout {
  id: string;
  name: string;
  symbol: string;
  timeframe: Timeframe;
  indicators: ChartIndicatorsState;
  drawings: ChartDrawing[];
  aiDrawings?: ChartDrawing[];
  updatedAt: string;
}

export type ChartThemeId =
  | 'institutional_dark'
  | 'ict_dark'
  | 'midnight_blue'
  | 'pure_black'
  | 'professional_light';

export interface ChartColorThemeConfig {
  id: ChartThemeId;
  name: string;
  bullishCandle: string;
  bearishCandle: string;
  bullishBorder: string;
  bearishBorder: string;
  bullishWick: string;
  bearishWick: string;
  chartBg: string;
  gridLines: string;
  textColor: string;
  crosshairColor: string;
  priceLineColor: string;
  volumeColor: string;
  supportColor: string;
  resistanceColor: string;
  trendlineColor: string;
  supplyZoneColor: string;
  demandZoneColor: string;
}

export interface ChartTemplate {
  id: string;
  name: string;
  themeConfig: ChartColorThemeConfig;
  indicators: ChartIndicatorsState;
  layers: ChartLayersState;
  updatedAt: string;
}

export type ChartLayoutCount = 1 | 2 | 4;

export interface ChartPaneConfig {
  id: string;
  symbol: string;
  timeframe: Timeframe;
}

export interface MultiAssetOpportunity {
  symbol: string;
  name: string;
  timeframe: Timeframe;
  decision: 'BUY' | 'SELL' | 'WAIT';
  confidenceScore: number;
  setupQualityRank: 'A+' | 'A' | 'B' | 'WAIT';
  price: number;
  trend: 'BULLISH' | 'BEARISH' | 'RANGING';
  confirmationType: string;
  selectedMethodology: string;
  riskRewardEstimate: number;
}

export interface JournalEntry {
  id: string;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice: number;
  lotSize: number;
  pnl: number;
  rMultiple: number;
  outcome: 'WIN' | 'LOSS' | 'BREAKEVEN' | 'OPEN';
  timeframe: Timeframe;
  setupTag: string;
  notes: string;
  signalId?: string;
  sourceTradeCode?: string;
  partialTp1Hit?: boolean;
  partialTp2Hit?: boolean;
  partialSlPct?: number;
  tradeDate: string;
  createdAt: string;
}

export interface PriceAlert {
  id: string;
  symbol: string;
  condition: 'ABOVE' | 'BELOW';
  targetPrice: number;
  status: 'ACTIVE' | 'TRIGGERED' | 'CANCELLED';
  note: string;
  triggeredAt?: string;
  createdAt: string;
}

export interface EconomicEvent {
  id: string;
  title: string;
  currency: string;
  impact: 'HIGH' | 'MEDIUM' | 'LOW';
  dateIso: string;
  forecast: string;
  previous: string;
  actual?: string;
  source: string;
}

export interface TerminalNotification {
  id: string;
  title: string;
  detail: string;
  level: 'info' | 'success' | 'warning';
  timestamp: string;
  read: boolean;
}

export interface VipMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'ADMIN' | 'VIP' | 'MEMBER';
  text: string;
  mediaUrl?: string;
  mediaType: 'none' | 'image' | 'video';
  replyToId?: string;
  replyPreview?: string;
  pinned: boolean;
  reactions: Record<string, string[]>;
  createdAt: string;
}

export interface VipMember {
  id: string;
  displayName: string;
  email?: string;
  plan: 'FREE' | 'MONTHLY_VIP' | 'QUARTERLY_VIP' | 'LIFETIME_VIP';
  status: 'none' | 'pending' | 'active' | 'muted' | 'blocked' | 'expired';
  amountUsd: number;
  paymentRef?: string;
  expiresAt?: string;
  joinedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface CustomAiProviderSummary {
  id: string;
  name: string;
  protocol: 'openai' | 'anthropic' | 'gemini';
  baseUrl: string;
  modelId: string;
  keyMasked: string;
  active: boolean;
  createdAt: string;
}

export interface AdminSettings {
  aiModel: string;
  aiThinkingLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  aiSystemNotes: string;
  autoVipOnJoin: boolean;
  pinConfiguredAt: string;
  exnessConfigured: boolean;
  exnessStatusMessage: string;
  activeCustomProviderId?: string | null;
  customProviders?: CustomAiProviderSummary[];
}

export interface UserCustomStrategy {
  id: string;
  name: string;
  rules: string;
  appliedToChart: boolean;
  updatedAt: string;
}
