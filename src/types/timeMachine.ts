export type ActiveSection = 'browser' | 'crypto' | 'wallet' | 'eras' | 'comparator';

export interface WalletData {
  ownerId: string;
  btcAddress: string;
  networkMode: string;
  fiatBalanceBrl: number;
  btcBalance: number;
  totalInvestedBrl: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WalletTransaction {
  id: string;
  ownerId: string;
  type: 'BUY' | 'SELL' | 'DEPOSIT';
  btcAmount: number;
  fiatAmountBrl: number;
  btcPriceBrl: number;
  btcPriceUsd: number;
  executionMode: 'LIVE' | 'HISTORICAL';
  referenceDate: string;
  createdAt?: unknown;
}

export interface TimeBookmark {
  id: string;
  date: string; // YYYY-MM-DD
  label: string;
  summary: string;
  featuredUrl: string;
  featuredCoin?: string;
}

export interface InternetEra {
  id: string;
  startYear: number;
  endYear: number;
  title: string;
  subtitle: string;
  connectionSpeed: string;
  dominantBrowser: string;
  screenResolution: string;
  globalUsers: string;
  brazilUsers: string;
  keyTech: string[];
  milestones: string[];
  popularSites: Array<{label: string; url: string}>;
  chromeStyle: 'retro' | 'web2' | 'modern';
}

export interface WaybackTimelineEntry {
  timestamp: string;
  formattedDate: string;
}

export interface WaybackCheckResponse {
  available: boolean;
  requestedUrl: string;
  requestedDate: string;
  closest: {
    timestamp: string;
    url: string;
    status: string;
  } | null;
  timeline: WaybackTimelineEntry[];
  error?: string;
}

export interface WaybackSnapshotResponse {
  ok: boolean;
  html: string;
  timestamp: string;
  sourceUrl: string;
  error?: string;
}

export interface CryptoHistoryPoint {
  date: string;
  close: number;
  high: number;
  low: number;
}

export interface CryptoCoinSnapshot {
  symbol: string;
  name: string;
  launchDate: string;
  existedOnDate: boolean;
  priceUsdOnDate: number | null;
  priceBrlOnDate: number | null;
  currentPriceUsd: number | null;
  currentPriceBrl: number | null;
  changeSinceDatePct: number | null;
  note?: string;
  series: CryptoHistoryPoint[];
}

export interface CryptoHistoryResponse {
  date: string;
  usdToBrlOnDate: number;
  currentUsdToBrl: number;
  coins: CryptoCoinSnapshot[];
  error?: string;
}
