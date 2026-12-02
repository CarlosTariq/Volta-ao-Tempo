import {useCallback, useEffect, useMemo, useState} from 'react';
import {onAuthStateChanged} from 'firebase/auth';
import type {User} from 'firebase/auth';
import {Calendar, ChevronLeft, ChevronRight, Shuffle} from 'lucide-react';
import {BitcoinWalletPanel} from './components/BitcoinWalletPanel';
import {ComparatorView} from './components/ComparatorView';
import {CryptoTimePanel} from './components/CryptoTimePanel';
import {HistoricalBrowser} from './components/HistoricalBrowser';
import {InternetEraPanel} from './components/InternetEraPanel';
import {TIME_BOOKMARKS, formatDatePtBr, getEraForYear} from './data/historicalEras';
import {auth} from './firebase';
import type {ActiveSection, CryptoHistoryResponse} from './types/timeMachine';

function clampDateIso(iso: string): string {
  const today = new Date().toISOString().slice(0, 10);
  if (iso < '1995-01-01') return '1995-01-01';
  if (iso > today) return today;
  return iso;
}

function shiftDate(iso: string, deltaYears: number, deltaMonths: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y + deltaYears, (m - 1) + deltaMonths, d));
  return clampDateIso(dt.toISOString().slice(0, 10));
}

export default function App() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Default to a compelling moment: Bitcoin $1,000 breakthrough & classic Web 2.0/HTML5 transition (2013-11-29)
  const [selectedDate, setSelectedDate] = useState<string>('2013-11-29');
  const [browserUrl, setBrowserUrl] = useState<string>('google.com');
  const [activeSection, setActiveSection] = useState<ActiveSection>('browser');

  const [cryptoData, setCryptoData] = useState<CryptoHistoryResponse | null>(null);
  const [cryptoLoading, setCryptoLoading] = useState<boolean>(false);
  const [cryptoError, setCryptoError] = useState<string | null>(null);
  const [cryptoRetryNonce, setCryptoRetryNonce] = useState(0);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const selectedYear = useMemo(() => Number(selectedDate.slice(0, 4)) || 2013, [selectedDate]);
  const currentEra = useMemo(() => getEraForYear(selectedYear), [selectedYear]);

  // Fetch real historical crypto prices whenever selectedDate changes
  useEffect(() => {
    let cancelled = false;
    async function loadCrypto() {
      setCryptoLoading(true);
      setCryptoError(null);
      try {
        const res = await fetch(`/api/crypto/history?date=${encodeURIComponent(selectedDate)}`);
        const json = (await res.json()) as CryptoHistoryResponse;
        if (cancelled) return;
        if (!res.ok || json.error) {
          setCryptoError(json.error || 'Erro ao carregar cotações históricas.');
        } else {
          setCryptoData(json);
        }
      } catch {
        if (cancelled) return;
        setCryptoError('Não foi possível conectar à API de histórico cripto.');
      } finally {
        if (!cancelled) setCryptoLoading(false);
      }
    }
    loadCrypto();
    return () => {
      cancelled = true;
    };
  }, [selectedDate, cryptoRetryNonce]);

  const btcCoin = useMemo(
    () => cryptoData?.coins.find((c) => c.symbol === 'BTC'),
    [cryptoData]
  );
  const ethCoin = useMemo(
    () => cryptoData?.coins.find((c) => c.symbol === 'ETH'),
    [cryptoData]
  );

  const handleSelectBookmark = useCallback((bookmarkId: string) => {
    const found = TIME_BOOKMARKS.find((b) => b.id === bookmarkId);
    if (!found) return;
    setSelectedDate(clampDateIso(found.date));
    setBrowserUrl(found.featuredUrl);
  }, []);

  const handleRandomTimeTravel = useCallback(() => {
    const candidates = TIME_BOOKMARKS.filter((b) => b.date !== selectedDate);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || TIME_BOOKMARKS[0];
    setSelectedDate(clampDateIso(pick.date));
    setBrowserUrl(pick.featuredUrl);
  }, [selectedDate]);

  const handleYearSliderChange = (year: number) => {
    const monthDay = selectedDate.slice(4); // -MM-DD
    setSelectedDate(clampDateIso(`${year}${monthDay}`));
  };

  const navItems: Array<{id: ActiveSection; label: string}> = [
    {id: 'browser', label: 'Navegador'},
    {id: 'crypto', label: 'Criptomoedas'},
    {id: 'wallet', label: 'Carteira BTC'},
    {id: 'eras', label: 'Eras da Web'},
    {id: 'comparator', label: 'Comparador'},
  ];

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Navigation Contract */}
      <header className="border-b border-slate-800/90 bg-[#0B0F17]/95 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveSection('browser')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            CronoNavegador
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 cursor-pointer ${
                    active
                      ? 'text-white border-amber-500'
                      : 'text-slate-400 border-transparent hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0 hidden sm:block">
            <button
              type="button"
              onClick={handleRandomTimeTravel}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Viajar para Época</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Time Travel Control Deck */}
        <section className="border border-slate-800 rounded-xl bg-[#121824] p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Máquina do Tempo da Web & Criptomoedas
              </h1>
              <p className="text-sm text-slate-400">
                Escolha qualquer data desde 1995 para navegar em sites arquivados, ver cotações reais de criptomoedas e explorar a internet da época.
              </p>
            </div>

            {/* Date Picker + Step Controls */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDate(selectedDate, -1, 0))}
                className="px-2.5 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-800 text-slate-300 rounded-lg hover:border-slate-700 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>1 ano</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDate(selectedDate, 0, -1))}
                className="px-2.5 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-800 text-slate-300 rounded-lg hover:border-slate-700 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                -1 mês
              </button>

              <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0B0F17] border border-amber-500/60 rounded-lg">
                <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                <input
                  type="date"
                  aria-label="Data da viagem no tempo"
                  min="1995-01-01"
                  max={todayIso}
                  value={selectedDate}
                  onChange={(e) => e.target.value && setSelectedDate(clampDateIso(e.target.value))}
                  className="bg-transparent text-sm font-mono tabular-nums text-white focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setSelectedDate(shiftDate(selectedDate, 0, 1))}
                disabled={selectedDate >= todayIso}
                className="px-2.5 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-800 text-slate-300 rounded-lg hover:border-slate-700 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                +1 mês
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(shiftDate(selectedDate, 1, 0))}
                disabled={selectedDate >= todayIso}
                className="px-2.5 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-800 text-slate-300 rounded-lg hover:border-slate-700 hover:text-white disabled:opacity-40 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>1 ano</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Year Scrubber */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400">
              <span>1995</span>
              <span className="text-amber-400 font-semibold">
                {formatDatePtBr(selectedDate)} · {currentEra.title}
              </span>
              <span>{todayIso.slice(0, 4)}</span>
            </div>
            <input
              type="range"
              aria-label="Linha do tempo por ano"
              min={1995}
              max={Number(todayIso.slice(0, 4))}
              value={selectedYear}
              onChange={(e) => handleYearSliderChange(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
            />
          </div>

          {/* Iconic Historical Bookmarks */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs text-slate-400 whitespace-nowrap shrink-0 mr-1">Marcos históricos:</span>
            {TIME_BOOKMARKS.map((bm) => {
              const active = selectedDate === bm.date;
              return (
                <button
                  key={bm.id}
                  type="button"
                  onClick={() => handleSelectBookmark(bm.id)}
                  title={bm.summary}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-500 text-amber-200'
                      : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {bm.label}
                </button>
              );
            })}
          </div>

          {/* Unboxed Synchronized Readout Strip (Web Era + BTC + ETH) */}
          <div className="pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4 md:divide-x md:divide-slate-800">
            <div className="md:pr-4">
              <div className="text-xs text-slate-400">Internet nessa data</div>
              <div className="text-sm font-semibold text-white mt-0.5">{currentEra.connectionSpeed}</div>
              <div className="text-xs text-slate-400 mt-0.5">
                {currentEra.dominantBrowser} · {currentEra.screenResolution}
              </div>
            </div>

            <div className="md:px-4">
              <div className="text-xs text-slate-400">Bitcoin (BTC) em {formatDatePtBr(selectedDate)}</div>
              <div className="text-base font-mono tabular-nums font-semibold text-white mt-0.5">
                {cryptoLoading
                  ? 'Carregando...'
                  : btcCoin?.existedOnDate && btcCoin.priceBrlOnDate !== null
                    ? `R$ ${btcCoin.priceBrlOnDate.toLocaleString('pt-BR', {maximumFractionDigits: btcCoin.priceBrlOnDate < 1 ? 4 : 2})} · US$ ${btcCoin.priceUsdOnDate?.toLocaleString('en-US', {maximumFractionDigits: (btcCoin.priceUsdOnDate ?? 0) < 1 ? 4 : 2})}`
                    : 'Ainda não existia'}
              </div>
              {btcCoin?.note && <div className="text-xs text-slate-400 mt-0.5">{btcCoin.note}</div>}
            </div>

            <div className="md:pl-4 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-400">Ethereum (ETH) em {formatDatePtBr(selectedDate)}</div>
                <div className="text-base font-mono tabular-nums font-semibold text-white mt-0.5">
                  {cryptoLoading
                    ? 'Carregando...'
                    : ethCoin?.existedOnDate && ethCoin.priceBrlOnDate !== null
                      ? `R$ ${ethCoin.priceBrlOnDate.toLocaleString('pt-BR', {maximumFractionDigits: 2})} · US$ ${ethCoin.priceUsdOnDate?.toLocaleString('en-US', {maximumFractionDigits: 2})}`
                      : 'Pré-lançamento (Ago/2015)'}
                </div>
              </div>
              {activeSection !== 'crypto' && (
                <button
                  type="button"
                  onClick={() => setActiveSection('crypto')}
                  className="px-3 py-1.5 text-xs font-medium text-amber-400 border border-amber-500/40 rounded-lg hover:bg-amber-500/10 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ver todas
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Active Workspace Section */}
        {activeSection === 'browser' && (
          <section className="space-y-8">
            <HistoricalBrowser
              url={browserUrl}
              onChangeUrl={setBrowserUrl}
              selectedDate={selectedDate}
              era={currentEra}
              btcPriceUsd={btcCoin?.priceUsdOnDate}
            />

            {/* Synchronized Crypto & Web Context Below Browser */}
            <CryptoTimePanel
              selectedDate={selectedDate}
              data={cryptoData}
              loading={cryptoLoading}
              error={cryptoError}
              onRetry={() => setCryptoRetryNonce((n) => n + 1)}
              onOpenWallet={() => setActiveSection('wallet')}
            />
          </section>
        )}

        {activeSection === 'crypto' && (
          <CryptoTimePanel
            selectedDate={selectedDate}
            data={cryptoData}
            loading={cryptoLoading}
            error={cryptoError}
            onRetry={() => setCryptoRetryNonce((n) => n + 1)}
            onOpenWallet={() => setActiveSection('wallet')}
          />
        )}

        {activeSection === 'wallet' && (
          <BitcoinWalletPanel
            user={user}
            authReady={authReady}
            selectedDate={selectedDate}
            btcSnapshot={btcCoin}
            usdToBrlLive={cryptoData?.currentUsdToBrl ?? 5.5}
          />
        )}

        {activeSection === 'eras' && (
          <InternetEraPanel
            currentEra={currentEra}
            selectedYear={selectedYear}
            onSelectEraYear={(yr) => setSelectedDate(clampDateIso(`${yr}-06-15`))}
            onOpenSiteInBrowser={(targetUrl) => {
              setBrowserUrl(targetUrl);
              setActiveSection('browser');
            }}
          />
        )}

        {activeSection === 'comparator' && (
          <ComparatorView
            initialDateA={selectedDate}
            onJumpToDate={(date) => {
              setSelectedDate(clampDateIso(date));
              setActiveSection('browser');
            }}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-5 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-[1360px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>CronoNavegador · Arquivo da Internet via Wayback Machine & Cotações Históricas de Mercado</span>
          <span className="font-mono tabular-nums">1995 — {todayIso.slice(0, 4)}</span>
        </div>
      </footer>
    </div>
  );
}
