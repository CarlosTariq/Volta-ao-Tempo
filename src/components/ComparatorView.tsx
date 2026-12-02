import {useEffect, useState} from 'react';
import {ArrowRight, RefreshCw} from 'lucide-react';
import {formatDatePtBr, getEraForYear} from '../data/historicalEras';
import type {CryptoHistoryResponse} from '../types/timeMachine';

interface ComparatorViewProps {
  initialDateA: string;
  onJumpToDate: (date: string) => void;
}

export function ComparatorView({initialDateA, onJumpToDate}: ComparatorViewProps) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [dateA, setDateA] = useState(initialDateA);
  const [dateB, setDateB] = useState(todayIso);

  const [dataA, setDataA] = useState<CryptoHistoryResponse | null>(null);
  const [dataB, setDataB] = useState<CryptoHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setDateA(initialDateA);
  }, [initialDateA]);

  useEffect(() => {
    let cancelled = false;
    async function loadBoth() {
      setLoading(true);
      try {
        const [resA, resB] = await Promise.all([
          fetch(`/api/crypto/history?date=${encodeURIComponent(dateA)}`),
          fetch(`/api/crypto/history?date=${encodeURIComponent(dateB)}`),
        ]);
        const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);
        if (cancelled) return;
        setDataA(jsonA);
        setDataB(jsonB);
      } catch {
        // keep partial if any
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadBoth();
    return () => {
      cancelled = true;
    };
  }, [dateA, dateB]);

  const eraA = getEraForYear(Number(dateA.slice(0, 4)) || 2000);
  const eraB = getEraForYear(Number(dateB.slice(0, 4)) || 2026);

  const coinsA = dataA?.coins ?? [];
  const coinsB = dataB?.coins ?? [];

  return (
    <div className="space-y-6">
      <div className="border border-slate-800 rounded-xl bg-[#121824] p-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Comparador de Épocas (Então vs. Hoje)</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Compare duas datas lado a lado: evolução da internet, velocidade de conexão e preço real das criptomoedas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Data A (Passado)</label>
            <input
              type="date"
              min="1995-01-01"
              max={todayIso}
              value={dateA}
              onChange={(e) => e.target.value && setDateA(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 mt-5 hidden sm:block" />
          <div>
            <label className="block text-xs text-slate-400 mb-1">Data B (Referência)</label>
            <input
              type="date"
              min="1995-01-01"
              max={todayIso}
              value={dateB}
              onChange={(e) => e.target.value && setDateB(e.target.value)}
              className="px-3 py-1.5 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {/* Infrastructure Side-by-Side */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {date: dateA, era: eraA, label: 'Data A'},
          {date: dateB, era: eraB, label: 'Data B'},
        ].map((side) => (
          <div key={side.label} className="border border-slate-800 rounded-xl bg-[#121824] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-xs font-mono text-amber-400 tabular-nums">
                  {side.label} · {formatDatePtBr(side.date)}
                </div>
                <div className="text-base font-semibold text-white mt-0.5">{side.era.title}</div>
              </div>
              <button
                type="button"
                onClick={() => onJumpToDate(side.date)}
                className="px-3 py-1.5 text-xs font-medium bg-slate-800 text-slate-200 rounded-lg hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Abrir no Navegador
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-400">Conexão média</div>
                <div className="font-mono tabular-nums text-white mt-0.5">{side.era.connectionSpeed}</div>
              </div>
              <div>
                <div className="text-slate-400">Navegador principal</div>
                <div className="text-white mt-0.5">{side.era.dominantBrowser}</div>
              </div>
              <div>
                <div className="text-slate-400">Resolução típica</div>
                <div className="font-mono tabular-nums text-white mt-0.5">{side.era.screenResolution}</div>
              </div>
              <div>
                <div className="text-slate-400">Usuários no Brasil</div>
                <div className="font-mono tabular-nums text-white mt-0.5">{side.era.brazilUsers}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Crypto Comparison Table */}
      <div className="border border-slate-800 rounded-xl bg-[#121824] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Comparação de Preços Cripto (USD)</h3>
          {loading && <RefreshCw className="w-4 h-4 text-amber-400 animate-spin" />}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400 bg-[#0E141F]">
                <th className="py-3 px-5">Ativo</th>
                <th className="py-3 px-5 text-right font-mono tabular-nums">{formatDatePtBr(dateA)}</th>
                <th className="py-3 px-5 text-right font-mono tabular-nums">{formatDatePtBr(dateB)}</th>
                <th className="py-3 px-5 text-right">Variação (A → B)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {coinsA.map((coinA) => {
                const coinB = coinsB.find((c) => c.symbol === coinA.symbol);
                const pA = coinA.priceUsdOnDate;
                const pB = coinB?.priceUsdOnDate ?? null;
                const diffPct = pA && pA > 0 && pB !== null ? ((pB - pA) / pA) * 100 : null;
                return (
                  <tr key={coinA.symbol} className="hover:bg-slate-800/30">
                    <td className="py-3 px-5">
                      <span className="font-mono text-xs font-semibold text-amber-400 mr-2">{coinA.symbol}</span>
                      <span className="text-slate-100">{coinA.name}</span>
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-200">
                      {pA !== null ? `US$ ${pA.toLocaleString('pt-BR', {maximumFractionDigits: 4})}` : 'Não existia'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-slate-200">
                      {pB !== null ? `US$ ${pB.toLocaleString('pt-BR', {maximumFractionDigits: 4})}` : 'Não existia'}
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums">
                      {diffPct === null ? (
                        <span className="text-slate-500">—</span>
                      ) : (
                        <span className={diffPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {diffPct >= 0 ? '+' : ''}
                          {diffPct.toLocaleString('pt-BR', {maximumFractionDigits: 1})}%
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
