import {Globe, Laptop, Users, Wifi} from 'lucide-react';
import {INTERNET_ERAS} from '../data/historicalEras';
import type {InternetEra} from '../types/timeMachine';

interface InternetEraPanelProps {
  currentEra: InternetEra;
  selectedYear: number;
  onSelectEraYear: (year: number) => void;
  onOpenSiteInBrowser: (url: string) => void;
}

export function InternetEraPanel({
  currentEra,
  selectedYear,
  onSelectEraYear,
  onOpenSiteInBrowser,
}: InternetEraPanelProps) {
  return (
    <div className="space-y-6">
      {/* Era Timeline Selector */}
      <div className="border border-slate-800 rounded-xl bg-[#121824] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-white">Linha do Tempo da Internet</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Selecione qualquer período para viajar no tempo e ver a infraestrutura, hábitos e sites da época.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-amber-400">
            Ano ativo: {selectedYear}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {INTERNET_ERAS.map((era) => {
            const isActive = era.id === currentEra.id;
            const targetYear = Math.round((era.startYear + era.endYear) / 2);
            return (
              <button
                key={era.id}
                type="button"
                onClick={() => onSelectEraYear(targetYear)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-amber-500/15 border-amber-500 text-white'
                    : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="font-mono text-xs tabular-nums text-amber-400">
                  {era.startYear}–{era.endYear}
                </div>
                <div className="text-xs font-semibold mt-1 line-clamp-2 leading-snug">{era.title}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Era Deep Dive */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-6">
          <div>
            <div className="text-xs font-mono tabular-nums text-amber-400">
              {currentEra.startYear} — {currentEra.endYear}
            </div>
            <h3 className="text-2xl font-semibold text-white mt-1">{currentEra.title}</h3>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">{currentEra.subtitle}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wifi className="w-3.5 h-3.5 text-amber-400" />
                <span>Velocidade Típica</span>
              </div>
              <div className="text-sm font-mono tabular-nums font-medium text-white">
                {currentEra.connectionSpeed}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Globe className="w-3.5 h-3.5 text-amber-400" />
                <span>Navegador Dominante</span>
              </div>
              <div className="text-sm font-medium text-white">{currentEra.dominantBrowser}</div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Laptop className="w-3.5 h-3.5 text-amber-400" />
                <span>Resolução Comum</span>
              </div>
              <div className="text-sm font-mono tabular-nums font-medium text-white">
                {currentEra.screenResolution}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>Pessoas Conectadas</span>
              </div>
              <div className="text-sm font-medium text-white tabular-nums">
                {currentEra.globalUsers} <span className="text-slate-400">· Brasil: {currentEra.brazilUsers}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="text-xs font-medium text-slate-400">Tecnologias e Padrões da Época</div>
            <div className="text-sm text-slate-200 leading-relaxed">
              {currentEra.keyTech.join(' · ')}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Cultural & Technical Milestones */}
          <div className="border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-4">
            <h4 className="text-base font-semibold text-white">Como era usar a internet</h4>
            <ul className="space-y-3 text-sm text-slate-300 leading-relaxed">
              {currentEra.milestones.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="font-mono text-xs text-amber-400 mt-1 shrink-0 tabular-nums">
                    0{idx + 1}.
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Clickable Iconic Sites of the Era */}
          <div className="border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-3">
            <h4 className="text-base font-semibold text-white">Abrir sites populares da época</h4>
            <p className="text-xs text-slate-400">
              Clique em um endereço para carregá-lo diretamente no Navegador Histórico na data selecionada.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {currentEra.popularSites.map((site) => (
                <button
                  key={site.url}
                  type="button"
                  onClick={() => onOpenSiteInBrowser(site.url)}
                  className="text-left px-3.5 py-2.5 rounded-lg bg-[#0B0F17] border border-slate-800 hover:border-amber-500/70 transition-colors cursor-pointer"
                >
                  <div className="text-sm font-medium text-white">{site.label}</div>
                  <div className="text-xs font-mono text-slate-400 truncate">{site.url}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
