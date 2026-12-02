import {useEffect, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  History,
  Monitor,
  RotateCw,
  ShieldCheck,
} from 'lucide-react';
import {QUICK_SITES, formatDatePtBr} from '../data/historicalEras';
import type {
  InternetEra,
  WaybackCheckResponse,
  WaybackSnapshotResponse,
} from '../types/timeMachine';
import {EraSiteReconstruction} from './EraSiteReconstruction';

interface HistoricalBrowserProps {
  url: string;
  onChangeUrl: (nextUrl: string) => void;
  selectedDate: string; // YYYY-MM-DD
  era: InternetEra;
  btcPriceUsd?: number | null;
}

type BrowserViewMode = 'wayback' | 'simulation';

function formatTimestampPtBr(ts: string): string {
  if (ts.length < 8) return ts;
  return `${ts.slice(6, 8)}/${ts.slice(4, 6)}/${ts.slice(0, 4)}`;
}

export function HistoricalBrowser({
  url,
  onChangeUrl,
  selectedDate,
  era,
  btcPriceUsd,
}: HistoricalBrowserProps) {
  const [addressInput, setAddressInput] = useState(url);
  const [historyStack, setHistoryStack] = useState<string[]>([url]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<BrowserViewMode>('wayback');

  const [checking, setChecking] = useState(false);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);
  const [checkData, setCheckData] = useState<WaybackCheckResponse | null>(null);
  const [snapshotHtml, setSnapshotHtml] = useState<string | null>(null);
  const [snapshotSourceUrl, setSnapshotSourceUrl] = useState<string | null>(null);
  const [activeTimestamp, setActiveTimestamp] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setAddressInput(url);
  }, [url]);

  const navigateTo = (targetUrl: string) => {
    const cleaned = targetUrl.trim();
    if (!cleaned) return;
    const nextStack = historyStack.slice(0, historyIdx + 1);
    if (nextStack[nextStack.length - 1] !== cleaned) {
      nextStack.push(cleaned);
      setHistoryStack(nextStack);
      setHistoryIdx(nextStack.length - 1);
    }
    onChangeUrl(cleaned);
  };

  const goBack = () => {
    if (historyIdx <= 0) return;
    const nextIdx = historyIdx - 1;
    setHistoryIdx(nextIdx);
    onChangeUrl(historyStack[nextIdx]);
  };

  const goForward = () => {
    if (historyIdx >= historyStack.length - 1) return;
    const nextIdx = historyIdx + 1;
    setHistoryIdx(nextIdx);
    onChangeUrl(historyStack[nextIdx]);
  };

  // Query Wayback availability whenever url, selectedDate, or reloadNonce changes
  useEffect(() => {
    let cancelled = false;
    const compactDate = selectedDate.replace(/-/g, '');

    async function loadCheckAndSnapshot() {
      setChecking(true);
      setErrorMsg(null);
      setSnapshotHtml(null);
      setCheckData(null);
      setActiveTimestamp(null);

      try {
        const res = await fetch(
          `/api/wayback/check?url=${encodeURIComponent(url)}&date=${encodeURIComponent(compactDate)}`
        );
        const data = (await res.json()) as WaybackCheckResponse;
        if (cancelled) return;

        setCheckData(data);
        setChecking(false);

        if (data.available && data.closest?.timestamp) {
          setActiveTimestamp(data.closest.timestamp);
        } else if (data.error) {
          setErrorMsg(data.error);
        }
      } catch {
        if (cancelled) return;
        setChecking(false);
        setErrorMsg('Falha de rede ao consultar o Internet Archive.');
      }
    }

    loadCheckAndSnapshot();
    return () => {
      cancelled = true;
    };
  }, [url, selectedDate, reloadNonce]);

  // Fetch sanitized HTML whenever activeTimestamp changes & viewMode === 'wayback'
  useEffect(() => {
    if (viewMode !== 'wayback' || !activeTimestamp) return;
    let cancelled = false;

    async function fetchHtmlSnapshot() {
      setLoadingSnapshot(true);
      setErrorMsg(null);
      try {
        const res = await fetch(
          `/api/wayback/snapshot?url=${encodeURIComponent(url)}&timestamp=${encodeURIComponent(activeTimestamp!)}`
        );
        const data = (await res.json()) as WaybackSnapshotResponse;
        if (cancelled) return;

        if (!res.ok || !data.html) {
          setSnapshotHtml(null);
          setErrorMsg(data.error || 'Não foi possível renderizar esta captura HTML diretamente.');
        } else {
          setSnapshotHtml(data.html);
          setSnapshotSourceUrl(data.sourceUrl);
        }
      } catch {
        if (cancelled) return;
        setSnapshotHtml(null);
        setErrorMsg('Tempo limite excedido ao carregar a página arquivada.');
      } finally {
        if (!cancelled) setLoadingSnapshot(false);
      }
    }

    fetchHtmlSnapshot();
    return () => {
      cancelled = true;
    };
  }, [url, activeTimestamp, viewMode]);

  const handleSubmitAddress = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo(addressInput);
  };

  const selectedYear = Number(selectedDate.slice(0, 4)) || 2005;
  const isRetroFrame = era.chromeStyle === 'retro';

  return (
    <div className="space-y-4">
      {/* Quick Iconic Sites & Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_SITES.map((site) => {
            const active = url.toLowerCase().includes(site.url);
            return (
              <button
                key={site.url}
                type="button"
                onClick={() => navigateTo(site.url)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-[#121824] text-slate-300 border border-slate-800 hover:border-slate-700 hover:text-white'
                }`}
              >
                {site.label}
              </button>
            );
          })}
        </div>

        {/* Mode Segmented Toggle */}
        <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('wayback')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'wayback'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Arquivo Real (Wayback)</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('simulation')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'simulation'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Simulação da Era</span>
          </button>
        </div>
      </div>

      {/* Browser Window Container */}
      <div className="border border-slate-800 rounded-xl overflow-hidden bg-[#121824]">
        {/* Adaptive Era Browser Chrome */}
        <div
          className={`px-3 py-2.5 border-b flex flex-wrap items-center gap-2.5 ${
            isRetroFrame
              ? 'bg-[#2a2f3a] border-slate-700 text-slate-200'
              : era.chromeStyle === 'web2'
                ? 'bg-[#1b2230] border-slate-700 text-slate-100'
                : 'bg-[#121824] border-slate-800 text-slate-100'
          }`}
        >
          {/* Navigation buttons */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={goBack}
              disabled={historyIdx <= 0}
              aria-label="Voltar"
              className="p-1.5 rounded-md bg-slate-900/60 border border-slate-700/80 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goForward}
              disabled={historyIdx >= historyStack.length - 1}
              aria-label="Avançar"
              className="p-1.5 rounded-md bg-slate-900/60 border border-slate-700/80 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              aria-label="Recarregar"
              className="p-1.5 rounded-md bg-slate-900/60 border border-slate-700/80 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCw className={`w-4 h-4 ${checking || loadingSnapshot ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {/* URL Address Bar */}
          <form onSubmit={handleSubmitAddress} className="flex-1 min-w-[220px] flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 bg-[#0B0F17] border border-slate-700 rounded-lg px-3 py-1.5 focus-within:border-amber-500">
              <Globe className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <input
                type="text"
                value={addressInput}
                onChange={(e) => setAddressInput(e.target.value)}
                placeholder="Digite qualquer domínio (ex: google.com, uol.com.br, bbc.com)"
                className="w-full bg-transparent text-xs font-mono text-slate-100 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-1.5 text-xs font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Abrir
            </button>
          </form>

          {/* Clean unboxed archival metadata */}
          <div className="flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums shrink-0">
            <span>{era.dominantBrowser.split('/')[0].trim()}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDatePtBr(selectedDate)}</span>
          </div>
        </div>

        {/* Wayback Machine Year Captures Strip (when available) */}
        {viewMode === 'wayback' && checkData?.timeline && checkData.timeline.length > 0 && (
          <div className="px-4 py-2 bg-[#0E141F] border-b border-slate-800 flex items-center justify-between gap-4 overflow-x-auto">
            <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap shrink-0">
              <span>Capturas reais em {selectedYear}:</span>
            </div>
            <div className="flex items-center gap-1.5">
              {checkData.timeline.map((item) => {
                const isSelected = activeTimestamp === item.timestamp;
                return (
                  <button
                    key={item.timestamp}
                    type="button"
                    onClick={() => setActiveTimestamp(item.timestamp)}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {item.formattedDate}
                  </button>
                );
              })}
            </div>
            {snapshotSourceUrl && (
              <a
                href={snapshotSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
              >
                <span>Abrir original</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        {/* Viewport Body */}
        <div className="relative h-[560px] bg-white overflow-auto">
          {viewMode === 'simulation' ? (
            <EraSiteReconstruction
              url={url}
              date={selectedDate}
              era={era}
              btcPriceUsd={btcPriceUsd}
              onNavigate={navigateTo}
            />
          ) : checking || loadingSnapshot ? (
            <div className="h-full bg-[#0E141F] text-slate-300 flex flex-col items-center justify-center p-8 text-center">
              <RotateCw className="w-7 h-7 text-amber-400 animate-spin mb-3" />
              <div className="text-sm font-medium text-white">
                {checking
                  ? `Buscando captura de ${url} perto de ${formatDatePtBr(selectedDate)}...`
                  : `Carregando HTML arquivado (${activeTimestamp ? formatTimestampPtBr(activeTimestamp) : ''})...`}
              </div>
              <p className="text-xs text-slate-400 mt-1.5 max-w-md">
                Consultando os servidores do Internet Archive Wayback Machine e higienizando o código para exibição segura.
              </p>
            </div>
          ) : snapshotHtml ? (
            <iframe
              title={`Arquivo histórico de ${url}`}
              srcDoc={snapshotHtml}
              sandbox="allow-same-origin"
              referrerPolicy="no-referrer"
              className="w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="h-full bg-[#0E141F] text-slate-200 flex flex-col items-center justify-center p-8 text-center">
              <div className="max-w-lg space-y-4">
                <h3 className="text-lg font-semibold text-white">
                  Captura HTML direta indisponível para esta data
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {errorMsg ||
                    `O Internet Archive não possui uma captura renderizável de "${url}" próxima a ${formatDatePtBr(selectedDate)} (ou o site exigia JavaScript/Flash dinâmico na época).`}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode('simulation')}
                    className="px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
                  >
                    Ver Simulação da Era ({selectedYear})
                  </button>
                  {checkData?.closest?.url && (
                    <a
                      href={checkData.closest.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-700 transition-colors"
                    >
                      <span>Abrir no Wayback Machine</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Browser Status Footer Bar */}
        <div className="px-4 py-2 bg-[#0E141F] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
            <span>
              {viewMode === 'wayback' && activeTimestamp
                ? `Captura arquivada em ${formatTimestampPtBr(activeTimestamp)}`
                : `Modo Simulação · ${era.title}`}
            </span>
          </div>
          <div className="font-mono tabular-nums text-slate-500">
            {era.connectionSpeed} · {era.screenResolution}
          </div>
        </div>
      </div>
    </div>
  );
}
