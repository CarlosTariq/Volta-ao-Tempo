import {useMemo, useState} from 'react';
import {ArrowDownRight, ArrowUpRight, Calculator, RefreshCw} from 'lucide-react';
import {formatDatePtBr} from '../data/historicalEras';
import type {CryptoCoinSnapshot, CryptoHistoryResponse} from '../types/timeMachine';

interface CryptoTimePanelProps {
  selectedDate: string;
  data: CryptoHistoryResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenWallet?: () => void;
  compact?: boolean;
}

type CurrencyCode = 'BRL' | 'USD';

function formatMoney(value: number | null, currency: CurrencyCode): string {
  if (value === null || Number.isNaN(value)) return '—';
  const symbol = currency === 'BRL' ? 'R$' : 'US$';
  if (value === 0) return `${symbol} 0,00`;
  if (value < 0.01) {
    return `${symbol} ${value.toLocaleString('pt-BR', {minimumFractionDigits: 5, maximumFractionDigits: 6})}`;
  }
  if (value < 1) {
    return `${symbol} ${value.toLocaleString('pt-BR', {minimumFractionDigits: 4, maximumFractionDigits: 4})}`;
  }
  return `${symbol} ${value.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

function formatPct(pct: number | null): string {
  if (pct === null || Number.isNaN(pct)) return '—';
  const sign = pct >= 0 ? '+' : '';
  if (Math.abs(pct) >= 10000) {
    return `${sign}${Math.round(pct).toLocaleString('pt-BR')}%`;
  }
  return `${sign}${pct.toLocaleString('pt-BR', {minimumFractionDigits: 1, maximumFractionDigits: 1})}%`;
}

export function CryptoTimePanel({
  selectedDate,
  data,
  loading,
  error,
  onRetry,
  onOpenWallet,
  compact = false,
}: CryptoTimePanelProps) {
  const [currency, setCurrency] = useState<CurrencyCode>('BRL');
  const [selectedSymbol, setSelectedSymbol] = useState<string>('BTC');
  const [investAmountStr, setInvestAmountStr] = useState<string>('1000');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const coins = data?.coins ?? [];

  const activeCoin: CryptoCoinSnapshot | undefined = useMemo(() => {
    const exact = coins.find((c) => c.symbol === selectedSymbol);
    if (exact && exact.series.length > 0) return exact;
    const anyWithSeries = coins.find((c) => c.series.length > 0);
    return exact ?? anyWithSeries ?? coins[0];
  }, [coins, selectedSymbol]);

  const investCoin: CryptoCoinSnapshot | undefined = useMemo(() => {
    const exact = coins.find((c) => c.symbol === selectedSymbol && (c.priceUsdOnDate ?? 0) > 0);
    if (exact) return exact;
    return coins.find((c) => (c.priceUsdOnDate ?? 0) > 0);
  }, [coins, selectedSymbol]);

  const investCalculation = useMemo(() => {
    const amount = Number(investAmountStr.replace(',', '.'));
    if (!investCoin || !amount || amount <= 0 || !investCoin.priceUsdOnDate || !investCoin.priceBrlOnDate) {
      return null;
    }
    const priceOnDate = currency === 'BRL' ? investCoin.priceBrlOnDate : investCoin.priceUsdOnDate;
    const priceNow = currency === 'BRL' ? investCoin.currentPriceBrl : investCoin.currentPriceUsd;
    if (!priceOnDate || priceOnDate <= 0) return null;

    const unitsBought = amount / priceOnDate;
    const currentValue = priceNow ? unitsBought * priceNow : null;
    const multiplier = currentValue ? currentValue / amount : null;

    return {
      coin: investCoin,
      amount,
      unitsBought,
      currentValue,
      multiplier,
    };
  }, [investAmountStr, investCoin, currency]);

  // Build SVG chart geometry for activeCoin.series
  const chartModel = useMemo(() => {
    const series = activeCoin?.series ?? [];
    if (series.length < 2) return null;

    const width = 640;
    const height = 190;
    const padX = 12;
    const padY = 18;
    const innerW = width - padX * 2;
    const innerH = height - padY * 2;

    const factor = currency === 'BRL' ? data?.usdToBrlOnDate ?? 1 : 1;
    const values = series.map((p) => p.close * factor);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = maxVal - minVal || minVal * 0.05 || 1;

    const points = series.map((pt, idx) => {
      const val = pt.close * factor;
      const x = padX + (idx / (series.length - 1)) * innerW;
      const y = padY + innerH - ((val - minVal) / range) * innerH;
      return {x, y, val, date: pt.date};
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(height - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

    // Find closest index to selectedDate
    let markerIdx = points.findIndex((p) => p.date === selectedDate);
    if (markerIdx === -1) {
      const targetMs = Date.parse(selectedDate);
      let bestDiff = Infinity;
      points.forEach((p, idx) => {
        const diff = Math.abs(Date.parse(p.date) - targetMs);
        if (diff < bestDiff) {
          bestDiff = diff;
          markerIdx = idx;
        }
      });
    }

    return {
      width,
      height,
      points,
      linePath,
      areaPath,
      minVal,
      maxVal,
      markerIdx: markerIdx >= 0 ? markerIdx : Math.floor(points.length / 2),
    };
  }, [activeCoin, currency, data?.usdToBrlOnDate, selectedDate]);

  const activePoint =
    chartModel && hoverIdx !== null && chartModel.points[hoverIdx]
      ? chartModel.points[hoverIdx]
      : chartModel
        ? chartModel.points[chartModel.markerIdx]
        : null;

  return (
    <div className="space-y-6">
      {/* Header Row with Currency Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">
            Mercado Cripto em {formatDatePtBr(selectedDate)}
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Cotações históricas reais comparadas ao valor atual · Câmbio na data: 1 USD ={' '}
            <span className="font-mono tabular-nums text-slate-300">
              R$ {(data?.usdToBrlOnDate ?? 0).toFixed(2)}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {onOpenWallet && (
            <button
              type="button"
              onClick={onOpenWallet}
              className="px-3.5 py-2 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Comprar BTC · Abrir Carteira
            </button>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setCurrency('BRL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                currency === 'BRL' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Real (BRL)
          </button>
          <button
            type="button"
            onClick={() => setCurrency('USD')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currency === 'USD' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dólar (USD)
          </button>
        </div>
        </div>
      </div>

      {loading ? (
        <div className="border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-3">
          {Array.from({length: 6}).map((_, i) => (
            <div key={i} className="h-10 bg-slate-800/50 rounded animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="border border-slate-800 rounded-xl bg-[#121824] p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-rose-400">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Tentar novamente</span>
          </button>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? '' : 'lg:grid-cols-12'} gap-6`}>
          {/* Historical Prices Table */}
          <div className={`${compact ? '' : 'lg:col-span-7'} border border-slate-800 rounded-xl bg-[#121824] overflow-hidden`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-medium text-slate-400 bg-[#0E141F]">
                    <th className="py-3 px-4">Criptomoeda</th>
                    <th className="py-3 px-4 text-right">Preço em {formatDatePtBr(selectedDate)}</th>
                    <th className="py-3 px-4 text-right">Preço Hoje</th>
                    <th className="py-3 px-4 text-right">Retorno até Hoje</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 text-sm">
                  {coins.map((coin) => {
                    const isSelected = activeCoin?.symbol === coin.symbol;
                    const priceThen = currency === 'BRL' ? coin.priceBrlOnDate : coin.priceUsdOnDate;
                    const priceNow = currency === 'BRL' ? coin.currentPriceBrl : coin.currentPriceUsd;
                    const pct = coin.changeSinceDatePct;
                    const isPositive = (pct ?? 0) >= 0;

                    return (
                      <tr
                        key={coin.symbol}
                        onClick={() => setSelectedSymbol(coin.symbol)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-amber-500/10' : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-xs font-semibold text-amber-400 w-10">
                              {coin.symbol}
                            </span>
                            <div>
                              <div className="font-medium text-slate-100 leading-tight">{coin.name}</div>
                              {coin.note && (
                                <div className="text-[11px] text-slate-400 mt-0.5 max-w-[260px] leading-snug">
                                  {coin.note}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-100 whitespace-nowrap">
                          {coin.existedOnDate ? formatMoney(priceThen, currency) : 'Não existia'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300 whitespace-nowrap">
                          {formatMoney(priceNow, currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {pct === null ? (
                            <span className="text-slate-500">—</span>
                          ) : (
                            <span
                              className={`inline-flex items-center justify-end gap-1 font-medium ${
                                isPositive ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {isPositive ? (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowDownRight className="w-3.5 h-3.5" />
                              )}
                              {formatPct(pct)}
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

          {/* Right Column: Chart + ROI Simulator */}
          <div className={`${compact ? 'grid grid-cols-1 md:grid-cols-2 gap-6' : 'lg:col-span-5 space-y-6'}`}>
            {/* 30-Day Window SVG Chart */}
            <div className="border border-slate-800 rounded-xl bg-[#121824] p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-slate-400">
                    Janela de 30 dias ao redor de {formatDatePtBr(selectedDate)}
                  </div>
                  <div className="text-base font-semibold text-white mt-0.5">
                    {activeCoin ? `${activeCoin.name} (${activeCoin.symbol})` : 'Bitcoin (BTC)'}
                  </div>
                </div>
                {activePoint && (
                  <div className="text-right">
                    <div className="text-sm font-mono tabular-nums font-semibold text-amber-400">
                      {formatMoney(activePoint.val, currency)}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-400">
                      {formatDatePtBr(activePoint.date)}
                    </div>
                  </div>
                )}
              </div>

              {chartModel ? (
                <div className="relative">
                  <svg
                    viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
                    className="w-full h-44 overflow-visible"
                    onMouseLeave={() => setHoverIdx(null)}
                  >
                    <defs>
                      <linearGradient id="cryptoAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
                        <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    <path d={chartModel.areaPath} fill="url(#cryptoAreaGrad)" />
                    <path d={chartModel.linePath} fill="none" stroke="#F59E0B" strokeWidth="2.2" />

                    {/* Marker for selected date */}
                    <line
                      x1={chartModel.points[chartModel.markerIdx].x}
                      y1={10}
                      x2={chartModel.points[chartModel.markerIdx].x}
                      y2={chartModel.height - 14}
                      stroke="#64748B"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <circle
                      cx={chartModel.points[chartModel.markerIdx].x}
                      cy={chartModel.points[chartModel.markerIdx].y}
                      r="4.5"
                      fill="#F59E0B"
                      stroke="#0B0F17"
                      strokeWidth="2"
                    />

                    {/* Hover crosshair */}
                    {hoverIdx !== null && chartModel.points[hoverIdx] && (
                      <circle
                        cx={chartModel.points[hoverIdx].x}
                        cy={chartModel.points[hoverIdx].y}
                        r="5"
                        fill="#FFFFFF"
                        stroke="#F59E0B"
                        strokeWidth="2"
                      />
                    )}

                    {/* Invisible hover columns */}
                    {chartModel.points.map((pt, idx) => (
                      <rect
                        key={pt.date}
                        x={pt.x - chartModel.width / chartModel.points.length / 2}
                        y={0}
                        width={chartModel.width / chartModel.points.length}
                        height={chartModel.height}
                        fill="transparent"
                        onMouseEnter={() => setHoverIdx(idx)}
                      />
                    ))}
                  </svg>
                  <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                    <span>Mín: {formatMoney(chartModel.minVal, currency)}</span>
                    <span>Máx: {formatMoney(chartModel.maxVal, currency)}</span>
                  </div>
                </div>
              ) : (
                <div className="h-44 flex items-center justify-center text-xs text-slate-400 text-center border border-dashed border-slate-800 rounded-lg p-4">
                  {activeCoin?.note ||
                    `Sem série diária em corretoras para ${activeCoin?.name ?? 'esta moeda'} em ${formatDatePtBr(selectedDate)}.`}
                </div>
              )}
            </div>

            {/* "E se eu tivesse investido?" Simulator */}
            <div className="border border-slate-800 rounded-xl bg-[#121824] p-5 space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Calculator className="w-4 h-4 text-amber-400" />
                <span>Simulador: E se eu tivesse comprado nessa data?</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Valor investido ({currency})
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={investAmountStr}
                    onChange={(e) => setInvestAmountStr(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Criptomoeda</label>
                  <select
                    value={investCoin?.symbol ?? ''}
                    onChange={(e) => setSelectedSymbol(e.target.value)}
                    disabled={!investCoin}
                    className="w-full px-3 py-2 text-sm bg-[#0B0F17] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                  >
                    {coins
                      .filter((c) => (c.priceUsdOnDate ?? 0) > 0)
                      .map((c) => (
                        <option key={c.symbol} value={c.symbol}>
                          {c.name} ({c.symbol})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {investCalculation ? (
                <div className="pt-3 border-t border-slate-800 grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-400">Quantidade adquirida</div>
                    <div className="text-base font-mono tabular-nums font-semibold text-slate-100 mt-0.5">
                      {investCalculation.unitsBought >= 1
                        ? investCalculation.unitsBought.toLocaleString('pt-BR', {maximumFractionDigits: 3})
                        : investCalculation.unitsBought.toLocaleString('pt-BR', {maximumFractionDigits: 6})}{' '}
                      {investCalculation.coin.symbol}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400">Valor hoje</div>
                    <div className="text-base font-mono tabular-nums font-semibold text-emerald-400 mt-0.5">
                      {formatMoney(investCalculation.currentValue, currency)}
                    </div>
                    {investCalculation.multiplier !== null && (
                      <div className="text-[11px] font-mono tabular-nums text-slate-400">
                        {investCalculation.multiplier.toLocaleString('pt-BR', {maximumFractionDigits: 1})}× o valor
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-400 pt-2 border-t border-slate-800">
                  Nenhuma das moedas listadas possuía cotação em mercado nesta data ({formatDatePtBr(selectedDate)}).
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
