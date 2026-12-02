import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const memoryCache = new Map<string, CacheEntry>();

function getCached<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown, ttlMs: number): void {
  if (memoryCache.size > 500) {
    const firstKey = memoryCache.keys().next().value;
    if (firstKey) memoryCache.delete(firstKey);
  }
  memoryCache.set(key, {
    expiresAt: Date.now() + ttlMs,
    data,
  });
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().trim();
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower === '[::1]' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  // Block IPv4 private/link-local/loopback/reserved ranges
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }
  // Block IPv6 private/link-local literals
  if (lower.includes(':') && (lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80'))) {
    return true;
  }
  return false;
}

function validateAndNormalizeUrl(rawInput: string): URL | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 500) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    if (isBlockedHostname(parsed.hostname)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sanitizeWaybackHtml(rawHtml: string, timestamp: string, targetUrl: URL): string {
  const origin = `${targetUrl.protocol}//${targetUrl.host}`;
  let html = rawHtml;

  // Strip scripts, event handlers, meta CSP, and object/embed tags
  html = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  html = html.replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '');
  html = html.replace(/<(object|embed|applet)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<(object|embed|applet)\b[^>]*\/?>/gi, '');
  html = html.replace(/<meta[^>]+http-equiv\s*=\s*["']?(Content-Security-Policy|X-Frame-Options|Refresh)["']?[^>]*>/gi, '');
  html = html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  html = html.replace(/(href|src|action)\s*=\s*["']\s*javascript:[^"']*["']/gi, '$1="#"');

  // Remove any existing <base> tags so ours takes precedence
  html = html.replace(/<base\b[^>]*>/gi, '');

  // Rewrite root-relative src/href to Wayback archive URLs so images and stylesheets load
  html = html.replace(
    /(<img\b[^>]*?\ssrc\s*=\s*)(["'])\/(?!\/)([^"']*)\2/gi,
    `$1$2https://web.archive.org/web/${timestamp}im_/${origin}/$3$2`
  );
  html = html.replace(
    /(<link\b[^>]*?\shref\s*=\s*)(["'])\/(?!\/)([^"']*)\2/gi,
    `$1$2https://web.archive.org/web/${timestamp}cs_/${origin}/$3$2`
  );
  html = html.replace(
    /(\ssrc\s*=\s*)(["'])\/\/([^"']*)\2/gi,
    `$1$2https://web.archive.org/web/${timestamp}im_/https://$3$2`
  );
  html = html.replace(
    /(\shref\s*=\s*)(["'])\/\/([^"']*)\2/gi,
    `$1$2https://web.archive.org/web/${timestamp}cs_/https://$3$2`
  );

  // Rewrite root-relative anchor links safely to point to archived page on archive.org (opening safely)
  html = html.replace(
    /(<a\b[^>]*?\shref\s*=\s*)(["'])\/(?!\/)([^"']*)\2/gi,
    `$1$2https://web.archive.org/web/${timestamp}/${origin}/$3$2 target="_blank" rel="noopener noreferrer"`
  );

  const baseTag = `<base href="https://web.archive.org/web/${timestamp}/${origin}/" target="_blank" />`;
  const styleInject = `<style>html, body { max-width: 100%; overflow-x: auto; } #wm-ipp-base, #wm-ipp { display: none !important; }</style>`;

  if (/<head\b[^>]*>/i.test(html)) {
    html = html.replace(/<head\b([^>]*)>/i, `<head$1>${baseTag}${styleInject}`);
  } else {
    html = `<head>${baseTag}${styleInject}</head>${html}`;
  }

  return html;
}

interface CoinMeta {
  symbol: string;
  name: string;
  launchDate: string;
}

const TRACKED_COINS: CoinMeta[] = [
  {symbol: 'BTC', name: 'Bitcoin', launchDate: '2010-07-17'},
  {symbol: 'ETH', name: 'Ethereum', launchDate: '2015-08-07'},
  {symbol: 'LTC', name: 'Litecoin', launchDate: '2013-04-28'},
  {symbol: 'XRP', name: 'XRP', launchDate: '2013-08-04'},
  {symbol: 'DOGE', name: 'Dogecoin', launchDate: '2013-12-15'},
  {symbol: 'BNB', name: 'BNB', launchDate: '2017-07-25'},
  {symbol: 'ADA', name: 'Cardano', launchDate: '2017-10-01'},
  {symbol: 'SOL', name: 'Solana', launchDate: '2020-04-10'},
];

interface CryptoHistoryPoint {
  date: string;
  close: number;
  high: number;
  low: number;
}

interface CryptoCoinSnapshot {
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

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'User-Agent': 'CronoNavegador/1.0 (Historical Web & Crypto Explorer)',
      Accept: 'application/json',
    },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

async function createServer() {
  const app = express();
  app.use(express.json({limit: '100kb'}));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  // Check Wayback Machine availability + CDX yearly timeline
  app.get('/api/wayback/check', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const rawDate = typeof req.query.date === 'string' ? req.query.date : '';

    const parsedUrl = validateAndNormalizeUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({error: 'URL inválida ou não permitida.'});
      return;
    }

    const cleanDate = rawDate.replace(/\D/g, '').slice(0, 8);
    if (!/^\d{8}$/.test(cleanDate)) {
      res.status(400).json({error: 'Data inválida. Use o formato YYYYMMDD.'});
      return;
    }

    const year = cleanDate.slice(0, 4);
    const cacheKey = `wb_check:${parsedUrl.href}:${cleanDate}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const availUrl = `https://archive.org/wayback/available?url=${encodeURIComponent(parsedUrl.href)}&timestamp=${cleanDate}`;
      const cdxUrl = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(parsedUrl.host + parsedUrl.pathname)}&from=${year}0101&to=${year}1231&output=json&limit=12&filter=statuscode:200&collapse=timestamp:6`;

      const [availResult, cdxResult] = await Promise.allSettled([
        fetchJsonWithTimeout(availUrl, 7000),
        fetchJsonWithTimeout(cdxUrl, 7000),
      ]);

      let closest: {timestamp: string; url: string; status: string} | null = null;
      if (availResult.status === 'fulfilled') {
        const data = availResult.value as {
          archived_snapshots?: {closest?: {available?: boolean; timestamp?: string; url?: string; status?: string}};
        };
        const snap = data?.archived_snapshots?.closest;
        if (snap && snap.available && snap.timestamp && snap.url) {
          closest = {
            timestamp: snap.timestamp,
            url: snap.url,
            status: snap.status || '200',
          };
        }
      }

      const timeline: Array<{timestamp: string; formattedDate: string}> = [];
      if (cdxResult.status === 'fulfilled' && Array.isArray(cdxResult.value)) {
        const rows = cdxResult.value as string[][];
        // Row 0 is header ["urlkey","timestamp","original",...]
        for (let i = 1; i < rows.length; i++) {
          const ts = rows[i]?.[1];
          if (ts && /^\d{8,14}$/.test(ts)) {
            const formattedDate = `${ts.slice(6, 8)}/${ts.slice(4, 6)}/${ts.slice(0, 4)}`;
            timeline.push({timestamp: ts, formattedDate});
          }
        }
      }

      // If closest wasn't returned by availability API but CDX found captures in that year, pick nearest CDX capture
      if (!closest && timeline.length > 0) {
        const targetNum = Number(cleanDate);
        let best = timeline[0];
        let bestDiff = Math.abs(Number(best.timestamp.slice(0, 8)) - targetNum);
        for (const item of timeline) {
          const diff = Math.abs(Number(item.timestamp.slice(0, 8)) - targetNum);
          if (diff < bestDiff) {
            best = item;
            bestDiff = diff;
          }
        }
        closest = {
          timestamp: best.timestamp,
          url: `https://web.archive.org/web/${best.timestamp}/${parsedUrl.href}`,
          status: '200',
        };
      }

      const payload = {
        available: Boolean(closest),
        requestedUrl: parsedUrl.href,
        requestedDate: cleanDate,
        closest,
        timeline,
      };
      setCached(cacheKey, payload, 1000 * 60 * 15);
      res.json(payload);
    } catch {
      res.status(502).json({
        available: false,
        requestedUrl: parsedUrl.href,
        requestedDate: cleanDate,
        closest: null,
        timeline: [],
        error: 'Não foi possível consultar o Internet Archive no momento.',
      });
    }
  });

  // Fetch & sanitize a Wayback Machine HTML snapshot for safe sandboxed iframe preview
  app.get('/api/wayback/snapshot', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const timestamp = typeof req.query.timestamp === 'string' ? req.query.timestamp.trim() : '';

    if (!/^\d{8,14}$/.test(timestamp)) {
      res.status(400).json({error: 'Timestamp inválido.'});
      return;
    }

    const parsedUrl = validateAndNormalizeUrl(rawUrl);
    if (!parsedUrl) {
      res.status(400).json({error: 'URL inválida.'});
      return;
    }

    const cacheKey = `wb_html:${timestamp}:${parsedUrl.href}`;
    const cached = getCached<{html: string; timestamp: string; sourceUrl: string}>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      const targetArchiveUrl = `https://web.archive.org/web/${timestamp}id_/${parsedUrl.href}`;
      const response = await fetch(targetArchiveUrl, {
        signal: AbortSignal.timeout(10000),
        headers: {
          'User-Agent': 'CronoNavegador/1.0 (Historical Web Viewer)',
          Accept: 'text/html,application/xhtml+xml',
        },
      });

      if (!response.ok) {
        res.status(502).json({error: `O arquivo retornou status ${response.status}.`});
        return;
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('xhtml') && !contentType.includes('text/plain')) {
        res.status(415).json({error: 'O conteúdo arquivado nesta captura não é uma página HTML renderizável.'});
        return;
      }

      const rawText = await response.text();
      if (rawText.length > 2_500_000) {
        res.status(413).json({error: 'Página arquivada excede o limite de tamanho para pré-visualização.'});
        return;
      }

      const sanitized = sanitizeWaybackHtml(rawText, timestamp, parsedUrl);
      const result = {
        ok: true,
        html: sanitized,
        timestamp,
        sourceUrl: `https://web.archive.org/web/${timestamp}/${parsedUrl.href}`,
      };
      setCached(cacheKey, result, 1000 * 60 * 30);
      res.json(result);
    } catch {
      res.status(502).json({error: 'Tempo esgotado ao carregar a página real do Internet Archive.'});
    }
  });

  // Historical Crypto Prices on chosen date + 30-day chart window + live prices
  app.get('/api/crypto/history', async (req, res) => {
    const rawDate = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      res.status(400).json({error: 'Data inválida. Use YYYY-MM-DD.'});
      return;
    }

    const targetDateMs = Date.parse(`${rawDate}T12:00:00Z`);
    if (Number.isNaN(targetDateMs)) {
      res.status(400).json({error: 'Data inválida.'});
      return;
    }

    const nowMs = Date.now();
    const clampedTargetMs = Math.min(targetDateMs, nowMs);
    const toTs = Math.floor(clampedTargetMs / 1000);
    const windowStartSec = toTs - 16 * 86400;
    const windowEndSec = Math.min(toTs + 14 * 86400, Math.floor(nowMs / 1000));

    const cacheKey = `crypto_hist_v2:${rawDate}`;
    const cached = getCached(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    try {
      // 1. Live USD->BRL & live crypto prices (Coinbase + Binance)
      let currentUsdToBrl = 5.75;
      const currentPricesUsd: Record<string, number> = {};

      const [cbRatesRes, binanceTickersRes] = await Promise.allSettled([
        fetchJsonWithTimeout('https://api.coinbase.com/v2/exchange-rates?currency=USD', 6000),
        fetchJsonWithTimeout('https://api.binance.com/api/v3/ticker/price', 6000),
      ]);

      if (cbRatesRes.status === 'fulfilled') {
        const rates = (cbRatesRes.value as {data?: {rates?: Record<string, string>}})?.data?.rates;
        if (rates?.BRL) {
          const brlRate = Number(rates.BRL);
          if (brlRate > 0) currentUsdToBrl = brlRate;
        }
        if (rates) {
          for (const coin of TRACKED_COINS) {
            const perUsd = Number(rates[coin.symbol]);
            if (perUsd > 0) {
              currentPricesUsd[coin.symbol] = 1 / perUsd;
            }
          }
        }
      }

      if (binanceTickersRes.status === 'fulfilled' && Array.isArray(binanceTickersRes.value)) {
        const tickers = binanceTickersRes.value as Array<{symbol?: string; price?: string}>;
        for (const coin of TRACKED_COINS) {
          const match = tickers.find((t) => t.symbol === `${coin.symbol}USDT`);
          const price = match?.price ? Number(match.price) : NaN;
          if (price > 0) {
            currentPricesUsd[coin.symbol] = price;
          }
        }
      }

      // 2. Historical USD/BRL rate on selected date via Frankfurter (ECB data back to 1999)
      let histUsdToBrl = currentUsdToBrl;
      try {
        if (rawDate >= '1999-01-04') {
          const fxRes = (await fetchJsonWithTimeout(
            `https://api.frankfurter.dev/v1/${rawDate}?base=USD&symbols=BRL`,
            5000
          )) as {rates?: {BRL?: number}};
          if (fxRes?.rates?.BRL && fxRes.rates.BRL > 0) {
            histUsdToBrl = fxRes.rates.BRL;
          }
        } else {
          histUsdToBrl = 1.15;
        }
      } catch {
        const yearNum = Number(rawDate.slice(0, 4));
        if (yearNum <= 1998) histUsdToBrl = 1.15;
        else if (yearNum <= 2002) histUsdToBrl = 2.45;
        else if (yearNum <= 2008) histUsdToBrl = 2.15;
        else histUsdToBrl = 1.85;
      }

      // 3. Cached full Blockchain.info BTC daily history (2009 -> today) for early BTC & fallback
      let btcAllSeries = getCached<Array<{x: number; y: number}>>('btc_blockchain_all');
      if (!btcAllSeries && rawDate >= '2009-01-03') {
        try {
          const bcData = (await fetchJsonWithTimeout(
            'https://api.blockchain.info/charts/market-price?timespan=all&format=json',
            8000
          )) as {values?: Array<{x: number; y: number}>};
          if (Array.isArray(bcData?.values)) {
            btcAllSeries = bcData.values;
            setCached('btc_blockchain_all', btcAllSeries, 1000 * 60 * 60 * 6);
          }
        } catch {
          // continue with Bitstamp/Binance
        }
      }

      // Helper to fetch 30-day window from Binance or Bitstamp or Blockchain.info
      async function fetchCoinSeries(symbol: string): Promise<CryptoHistoryPoint[]> {
        // Try Binance first (Aug 2017 -> present for all 8 coins)
        if (rawDate >= '2017-08-18') {
          try {
            const startMs = windowStartSec * 1000;
            const endMs = windowEndSec * 1000;
            const klines = (await fetchJsonWithTimeout(
              `https://api.binance.com/api/v3/klines?symbol=${symbol}USDT&interval=1d&startTime=${startMs}&endTime=${endMs}&limit=31`,
              6000
            )) as Array<[number, string, string, string, string]>;

            if (Array.isArray(klines) && klines.length > 0) {
              return klines
                .map((k) => ({
                  date: new Date(k[0]).toISOString().slice(0, 10),
                  high: Number(k[2]),
                  low: Number(k[3]),
                  close: Number(k[4]),
                }))
                .filter((p) => p.close > 0);
            }
          } catch {
            // fallback below
          }
        }

        // Try Bitstamp OHLC (BTC since 2011-09, ETH/LTC/XRP since 2016/2017)
        if (['BTC', 'ETH', 'LTC', 'XRP'].includes(symbol)) {
          try {
            const pair = `${symbol.toLowerCase()}usd`;
            const bsRes = (await fetchJsonWithTimeout(
              `https://www.bitstamp.net/api/v2/ohlc/${pair}/?step=86400&limit=31&start=${windowStartSec}`,
              6000
            )) as {data?: {ohlc?: Array<{timestamp: string; high: string; low: string; close: string}>}};
            const ohlc = bsRes?.data?.ohlc ?? [];
            const mapped = ohlc
              .map((row) => ({
                date: new Date(Number(row.timestamp) * 1000).toISOString().slice(0, 10),
                high: Number(row.high),
                low: Number(row.low),
                close: Number(row.close),
              }))
              .filter((p) => p.close > 0);
            if (mapped.length > 0) return mapped;
          } catch {
            // fallback below
          }
        }

        // Try Blockchain.info series for BTC (2010 -> present)
        if (symbol === 'BTC' && btcAllSeries && btcAllSeries.length > 0) {
          const inWindow = btcAllSeries
            .filter((pt) => pt.x >= windowStartSec - 86400 && pt.x <= windowEndSec + 86400 && pt.y > 0)
            .map((pt) => ({
              date: new Date(pt.x * 1000).toISOString().slice(0, 10),
              high: pt.y,
              low: pt.y,
              close: pt.y,
            }));
          if (inWindow.length > 0) return inWindow;
        }

        return [];
      }

      const results: CryptoCoinSnapshot[] = await Promise.all(
        TRACKED_COINS.map(async (coin) => {
          const currentUsd = currentPricesUsd[coin.symbol] ?? null;
          const currentBrl = currentUsd !== null ? currentUsd * currentUsdToBrl : null;

          // Pre-exchange historical Bitcoin milestones
          if (coin.symbol === 'BTC' && rawDate < coin.launchDate) {
            if (rawDate < '2009-01-03') {
              return {
                symbol: coin.symbol,
                name: coin.name,
                launchDate: coin.launchDate,
                existedOnDate: false,
                priceUsdOnDate: null,
                priceBrlOnDate: null,
                currentPriceUsd: currentUsd,
                currentPriceBrl: currentBrl,
                changeSinceDatePct: null,
                note:
                  rawDate >= '2008-10-31'
                    ? 'Whitepaper publicado em 31/10/2008; rede ainda não havia sido lançada.'
                    : 'Antes da criação do Bitcoin (Bloco Gênese: 03/01/2009).',
                series: [],
              };
            }
            if (rawDate >= '2009-01-03' && rawDate < '2009-10-05') {
              return {
                symbol: coin.symbol,
                name: coin.name,
                launchDate: coin.launchDate,
                existedOnDate: true,
                priceUsdOnDate: 0,
                priceBrlOnDate: 0,
                currentPriceUsd: currentUsd,
                currentPriceBrl: currentBrl,
                changeSinceDatePct: null,
                note: 'Rede ativa desde 03/01/2009, ainda sem cotação em corretoras ($0.00).',
                series: [],
              };
            }
            if (rawDate >= '2009-10-05' && rawDate < '2010-05-22') {
              const pUsd = 0.00076;
              return {
                symbol: coin.symbol,
                name: coin.name,
                launchDate: coin.launchDate,
                existedOnDate: true,
                priceUsdOnDate: pUsd,
                priceBrlOnDate: pUsd * histUsdToBrl,
                currentPriceUsd: currentUsd,
                currentPriceBrl: currentBrl,
                changeSinceDatePct: currentUsd ? ((currentUsd - pUsd) / pUsd) * 100 : null,
                note: 'Cotação pioneira da New Liberty Standard (~1.309 BTC por US$ 1).',
                series: [],
              };
            }
            const pUsd = 0.0041;
            return {
              symbol: coin.symbol,
              name: coin.name,
              launchDate: coin.launchDate,
              existedOnDate: true,
              priceUsdOnDate: pUsd,
              priceBrlOnDate: pUsd * histUsdToBrl,
              currentPriceUsd: currentUsd,
              currentPriceBrl: currentBrl,
              changeSinceDatePct: currentUsd ? ((currentUsd - pUsd) / pUsd) * 100 : null,
              note: 'Era do Bitcoin Pizza Day (22/05/2010: 10.000 BTC por 2 pizzas = US$ 41).',
              series: [],
            };
          }

          if (rawDate < coin.launchDate) {
            return {
              symbol: coin.symbol,
              name: coin.name,
              launchDate: coin.launchDate,
              existedOnDate: false,
              priceUsdOnDate: null,
              priceBrlOnDate: null,
              currentPriceUsd: currentUsd,
              currentPriceBrl: currentBrl,
              changeSinceDatePct: null,
              note: `Ainda não existia no mercado (início em ${coin.launchDate.split('-').reverse().join('/')}).`,
              series: [],
            };
          }

          const series = await fetchCoinSeries(coin.symbol);

          let match = series.find((s) => s.date === rawDate);
          if (!match && series.length > 0) {
            let best = series[0];
            let bestDiff = Math.abs(Date.parse(best.date) - targetDateMs);
            for (const s of series) {
              const diff = Math.abs(Date.parse(s.date) - targetDateMs);
              if (diff < bestDiff) {
                best = s;
                bestDiff = diff;
              }
            }
            match = best;
          }

          const priceUsd = match?.close ?? null;
          const priceBrl = priceUsd !== null ? priceUsd * histUsdToBrl : null;
          const changePct =
            priceUsd && priceUsd > 0 && currentUsd ? ((currentUsd - priceUsd) / priceUsd) * 100 : null;

          return {
            symbol: coin.symbol,
            name: coin.name,
            launchDate: coin.launchDate,
            existedOnDate: priceUsd !== null,
            priceUsdOnDate: priceUsd,
            priceBrlOnDate: priceBrl,
            currentPriceUsd: currentUsd,
            currentPriceBrl: currentBrl,
            changeSinceDatePct: changePct,
            note:
              priceUsd === null
                ? 'Sem histórico de negociação em corretora aberta para esta data exata.'
                : undefined,
            series,
          };
        })
      );

      const payload = {
        date: rawDate,
        usdToBrlOnDate: histUsdToBrl,
        currentUsdToBrl,
        coins: results,
      };
      setCached(cacheKey, payload, 1000 * 60 * 30);
      res.json(payload);
    } catch {
      res.status(502).json({error: 'Erro ao consultar dados históricos de criptomoedas.'});
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CronoNavegador server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
