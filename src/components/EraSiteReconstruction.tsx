import {useState} from 'react';
import type {InternetEra} from '../types/timeMachine';

interface EraSiteReconstructionProps {
  url: string;
  date: string;
  era: InternetEra;
  btcPriceUsd?: number | null;
  onNavigate: (nextUrl: string) => void;
}

function extractDomain(rawUrl: string): string {
  const cleaned = rawUrl.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0] || 'google.com';
  return cleaned.toLowerCase();
}

export function EraSiteReconstruction({
  url,
  date,
  era,
  btcPriceUsd,
  onNavigate,
}: EraSiteReconstructionProps) {
  const year = Number(date.slice(0, 4)) || 2000;
  const domain = extractDomain(url);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchOutput, setSearchOutput] = useState<string | null>(null);

  const handleSimulatedSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOutput(`Resultados simulados de ${year} para "${searchTerm.trim()}" em ${domain}.`);
  };

  // GOOGLE RECONSTRUCTION (1998–2026)
  if (domain.includes('google.')) {
    const isBeta = year <= 1999;
    const isClassic2000s = year >= 2000 && year <= 2012;
    return (
      <div className="min-h-full bg-white text-black font-sans flex flex-col justify-between p-6">
        <div className="flex justify-end gap-4 text-xs text-blue-800 underline">
          {!isBeta && (
            <>
              <button type="button" onClick={() => onNavigate('youtube.com')} className="hover:text-red-700 cursor-pointer">
                {year >= 2006 ? 'Vídeos' : 'Grupos'}
              </button>
              <button type="button" onClick={() => onNavigate('wikipedia.org')} className="hover:text-red-700 cursor-pointer">
                Diretório
              </button>
              <button type="button" onClick={() => onNavigate('nytimes.com')} className="hover:text-red-700 cursor-pointer">
                Notícias
              </button>
            </>
          )}
        </div>

        <div className="max-w-xl mx-auto w-full text-center my-auto py-12">
          <div
            className={`select-none mb-6 ${isBeta ? 'font-serif text-6xl tracking-tight' : 'font-serif text-6xl tracking-tight font-bold'}`}
          >
            <span style={{color: '#1849C6'}}>G</span>
            <span style={{color: '#D62D20'}}>o</span>
            <span style={{color: '#FFA700'}}>o</span>
            <span style={{color: '#1849C6'}}>g</span>
            <span style={{color: '#008744'}}>l</span>
            <span style={{color: '#D62D20'}}>e</span>
            {isBeta && <span className="text-lg text-slate-600 align-top ml-1 font-sans">BETA</span>}
          </div>

          <form onSubmit={handleSimulatedSearch} className="space-y-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isBeta ? 'Pesquisar ~25 milhões de páginas...' : `Pesquisar na Web (${year})`}
              className={`w-full max-w-md px-3 py-1.5 text-sm text-black bg-white ${
                isBeta || isClassic2000s
                  ? 'border-2 border-inset border-slate-400 rounded-none'
                  : 'border border-slate-300 rounded-full px-4 py-2.5 shadow-sm'
              }`}
            />
            <div className="flex items-center justify-center gap-2 pt-1">
              <button
                type="submit"
                className={`px-4 py-1.5 text-xs font-medium cursor-pointer ${
                  isBeta || isClassic2000s
                    ? 'bg-[#e8e8e8] border border-slate-500 text-black hover:bg-[#dcdcdc]'
                    : 'bg-slate-100 border border-slate-200 text-slate-700 rounded hover:bg-slate-200'
                }`}
              >
                Pesquisa Google
              </button>
              <button
                type="button"
                onClick={() => onNavigate('bitcoin.org')}
                className={`px-4 py-1.5 text-xs font-medium cursor-pointer ${
                  isBeta || isClassic2000s
                    ? 'bg-[#e8e8e8] border border-slate-500 text-black hover:bg-[#dcdcdc]'
                    : 'bg-slate-100 border border-slate-200 text-slate-700 rounded hover:bg-slate-200'
                }`}
              >
                Estou com sorte
              </button>
            </div>
          </form>

          {searchOutput && (
            <div className="mt-6 p-3 bg-amber-50 border border-amber-300 text-left text-xs text-slate-800">
              {searchOutput}
            </div>
          )}

          {isBeta && (
            <p className="mt-6 text-xs text-slate-700 font-serif">
              Índice da Universidade Stanford · Conexão recomendada: 56 kbps
            </p>
          )}
        </div>

        <div className="text-center text-xs text-slate-600 border-t border-slate-200 pt-3">
          © {year} Google · Reconstrução interativa da era {era.startYear}–{era.endYear}
        </div>
      </div>
    );
  }

  // BITCOIN.ORG RECONSTRUCTION
  if (domain.includes('bitcoin.')) {
    const preLaunch = year < 2009;
    if (preLaunch) {
      return (
        <div className="min-h-full bg-[#e6e6e6] text-black font-mono p-8 flex items-center justify-center">
          <div className="max-w-lg w-full bg-white border-2 border-slate-500 p-6 space-y-3">
            <h2 className="text-base font-bold text-red-700">DNS_PROBE_FINISHED_NXDOMAIN ({year})</h2>
            <p className="text-xs leading-relaxed text-slate-700">
              Em {date.split('-').reverse().join('/')}, o domínio <strong>bitcoin.org</strong> ainda não havia sido
              registrado. O domínio foi registrado em 18 de agosto de 2008 e o whitepaper foi publicado em 31 de outubro
              de 2008.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('yahoo.com')}
              className="px-3 py-1.5 text-xs bg-slate-200 border border-slate-500 hover:bg-slate-300 cursor-pointer"
            >
              Explorar sites de {year} (Yahoo!)
            </button>
          </div>
        </div>
      );
    }

    const isEarly = year <= 2012;
    return (
      <div className={`min-h-full p-6 ${isEarly ? 'bg-[#f4f4f0] text-[#111] font-sans' : 'bg-[#ffffff] text-slate-900'}`}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center justify-between border-b border-slate-300 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#f7931a] text-white font-bold text-lg">
                ₿
              </span>
              <span className="text-xl font-bold tracking-tight">bitcoin.org</span>
            </div>
            <div className="text-xs font-mono text-slate-600 tabular-nums">
              Arquivo: {year} · BTC ≈ {btcPriceUsd !== null && btcPriceUsd !== undefined ? `$${btcPriceUsd.toLocaleString('en-US', {maximumFractionDigits: 4})}` : 'Pré-mercado ($0.00)'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-4">
              <h1 className="text-2xl font-bold text-slate-900">
                {isEarly
                  ? 'Bitcoin: Um Sistema de Dinheiro Eletrônico Ponto-a-Ponto'
                  : 'Bitcoin é uma rede de pagamento inovadora e um novo tipo de dinheiro.'}
              </h1>
              <p className="text-sm leading-relaxed text-slate-700">
                {isEarly
                  ? 'Versão inicial v0.1–v0.6 mantida por Satoshi Nakamoto e primeiros desenvolvedores. Transações ponto-a-ponto sem autoridade central, mineradas via CPU e primeiras GPUs.'
                  : 'Software de código aberto construído sobre tecnologia peer-to-peer sem autoridade central ou bancos; a gestão das transações e emissão de bitcoins é feita coletivamente pela rede.'}
              </p>

              <div className="p-4 bg-[#fff8ed] border border-[#f7931a]/40 text-xs text-slate-800 space-y-1.5">
                <div className="font-bold text-[#c26a00]">Resumo Técnico da Rede em {year}</div>
                <p>Algoritmo de Consenso: Proof-of-Work (SHA-256)</p>
                <p>
                  Recompensa por Bloco:{' '}
                  {year < 2012
                    ? '50 BTC'
                    : year < 2016
                      ? '25 BTC'
                      : year < 2020
                        ? '12,5 BTC'
                        : year < 2024
                          ? '6,25 BTC'
                          : '3,125 BTC'}
                </p>
              </div>
            </div>

            <div className="bg-slate-100 border border-slate-300 p-4 space-y-3 h-fit">
              <div className="text-xs font-bold text-slate-900">Recursos da Época</div>
              <ul className="text-xs text-blue-700 space-y-2 underline">
                <li>Whitepaper Original (Satoshi Nakamoto, 2008)</li>
                <li>{isEarly ? 'Baixar Bitcoin-Qt / cliente v0.3' : 'Escolher Carteira Bitcoin'}</li>
                <li>Especificação do Protocolo P2P</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // YOUTUBE RECONSTRUCTION (2005+)
  if (domain.includes('youtube.')) {
    if (year < 2005) {
      return (
        <div className="min-h-full bg-[#e6e6e6] text-black font-mono p-8 flex items-center justify-center">
          <div className="max-w-lg w-full bg-white border-2 border-slate-500 p-6 space-y-3">
            <h2 className="text-base font-bold text-red-700">Domínio inexistente em {year}</h2>
            <p className="text-xs text-slate-700">
              O YouTube foi fundado apenas em fevereiro de 2005. Em {year}, vídeos na web exigiam plugins como RealPlayer,
              QuickTime ou Windows Media Player.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('uol.com.br')}
              className="px-3 py-1.5 text-xs bg-slate-200 border border-slate-500 cursor-pointer"
            >
              Visitar UOL ({year})
            </button>
          </div>
        </div>
      );
    }

    const isRetroYt = year <= 2011;
    return (
      <div className="min-h-full bg-[#f1f1f1] text-slate-900 font-sans">
        <div className="bg-white border-b border-slate-300 px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 font-bold text-xl tracking-tight">
            <span>You</span>
            <span className="bg-[#cc181e] text-white px-1.5 py-0.5 rounded text-lg">Tube</span>
            {isRetroYt && <span className="text-[11px] font-normal text-slate-500 ml-1">Broadcast Yourself™</span>}
          </div>
          <form onSubmit={handleSimulatedSearch} className="flex-1 max-w-md flex">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={`Buscar vídeos (${year})`}
              className="flex-1 px-3 py-1 text-xs border border-slate-400 bg-white"
            />
            <button type="submit" className="px-3 py-1 text-xs bg-slate-200 border border-l-0 border-slate-400 cursor-pointer">
              Buscar
            </button>
          </form>
        </div>

        <div className="p-5 max-w-4xl mx-auto">
          {searchOutput && (
            <div className="mb-4 p-2.5 bg-yellow-50 border border-yellow-300 text-xs">{searchOutput}</div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-black aspect-video flex flex-col items-center justify-center text-white p-6 border border-slate-400">
              <div className="text-xs font-mono text-slate-400 mb-2">
                {isRetroYt ? 'Adobe Flash Player 9 · 360p FLV' : 'HTML5 Video Player · 1080p'}
              </div>
              <div className="text-base font-semibold text-center">
                {year <= 2007
                  ? 'Me at the zoo — Primeiro vídeo da história do YouTube'
                  : `Vídeos em Destaque de ${year}`}
              </div>
              <div className="mt-4 w-full max-w-xs h-1.5 bg-slate-700">
                <div className="w-1/3 h-full bg-[#cc181e]" />
              </div>
            </div>

            <div className="bg-white border border-slate-300 p-3 space-y-3">
              <div className="text-xs font-bold text-slate-800 border-b border-slate-200 pb-1.5">
                {isRetroYt ? 'Vídeos em Destaque (Avaliação 5 Estrelas)' : 'Recomendados na Época'}
              </div>
              {[
                {title: 'Evolution of Dance', views: '12.4M views'},
                {title: 'Charlie Bit My Finger', views: '8.9M views'},
                {title: 'Apresentação iPhone / Tech Keynote', views: '4.1M views'},
                {title: 'Como funcionava a banda larga', views: '920K views'},
              ].map((vid) => (
                <div key={vid.title} className="flex gap-2 items-start text-xs">
                  <div className="w-16 h-10 bg-slate-800 shrink-0 flex items-center justify-center text-[10px] text-slate-300 font-mono">
                    {isRetroYt ? '4:3' : '16:9'}
                  </div>
                  <div>
                    <div className="font-semibold text-blue-800 leading-tight">{vid.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{vid.views}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // YAHOO / UOL / PORTALS RECONSTRUCTION (1995-2008)
  if (domain.includes('yahoo.') || domain.includes('uol.')) {
    const isUol = domain.includes('uol.');
    return (
      <div className="min-h-full bg-[#fffff8] text-black font-serif p-5">
        <div className="max-w-3xl mx-auto border border-slate-400 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between border-b-2 border-red-700 pb-3 mb-4 gap-2">
            <div className="text-3xl font-bold tracking-tight" style={{color: isUol ? '#d40000' : '#7b0099'}}>
              {isUol ? 'UOL — Universo Online' : 'YAHOO!'}
            </div>
            <div className="text-xs font-mono text-slate-600">Edição de {date.split('-').reverse().join('/')}</div>
          </div>

          <div className="bg-[#eeeeee] border border-slate-300 p-2.5 mb-4 text-xs flex flex-wrap gap-3 justify-center font-sans">
            <button type="button" onClick={() => onNavigate('google.com')} className="text-blue-800 underline cursor-pointer">
              Buscador
            </button>
            <span>|</span>
            <button type="button" onClick={() => onNavigate('nytimes.com')} className="text-blue-800 underline cursor-pointer">
              Notícias Internacionais
            </button>
            <span>|</span>
            <button type="button" onClick={() => onNavigate('mercadolivre.com.br')} className="text-blue-800 underline cursor-pointer">
              Classificados & Compras
            </button>
            <span>|</span>
            <button type="button" onClick={() => onNavigate('wikipedia.org')} className="text-blue-800 underline cursor-pointer">
              Enciclopédia
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-sans text-xs">
            <div className="border border-slate-300 p-3 space-y-2">
              <div className="font-bold bg-[#dde5f4] px-2 py-1 text-slate-900">Diretório da Web ({year})</div>
              <ul className="space-y-1.5 text-blue-800 underline">
                <li>Computadores & Internet · Modems & Provedores</li>
                <li>Notícias & Economia · Bolsa & Câmbio</li>
                <li>Bate-papo (Salas por idade e cidade)</li>
                <li>Entretenimento · Cinema, Música MIDI & MP3</li>
              </ul>
            </div>
            <div className="border border-slate-300 p-3 space-y-2">
              <div className="font-bold bg-[#f4e4dd] px-2 py-1 text-slate-900">Manchetes da Época</div>
              <p className="text-slate-800 leading-relaxed">
                Conexão típica em {year}: <strong>{era.connectionSpeed}</strong>. Navegador mais usado:{' '}
                <strong>{era.dominantBrowser}</strong>.
              </p>
              <p className="text-slate-600">{era.milestones[0]}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // GENERIC AUTHENTIC ERA RECONSTRUCTION FOR ANY DOMAIN
  const isRetro = era.chromeStyle === 'retro';
  return (
    <div
      className={`min-h-full p-6 ${
        isRetro
          ? 'bg-[#e9e7e0] text-[#111] font-serif'
          : era.chromeStyle === 'web2'
            ? 'bg-[#f4f6f9] text-slate-900 font-sans'
            : 'bg-white text-slate-900 font-sans'
      }`}
    >
      <div
        className={`max-w-3xl mx-auto p-6 ${
          isRetro
            ? 'bg-white border-2 border-slate-500'
            : era.chromeStyle === 'web2'
              ? 'bg-white border border-slate-300 rounded-md shadow-sm'
              : 'bg-white border border-slate-200 rounded-xl'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300 pb-4 mb-5">
          <div>
            <div className="text-xs font-mono text-slate-500">http://{domain}/</div>
            <h1 className="text-2xl font-bold mt-1">{domain}</h1>
          </div>
          <div className="text-xs font-mono bg-slate-100 border border-slate-300 px-2.5 py-1 text-slate-700">
            Reconstrução · {date.split('-').reverse().join('/')}
          </div>
        </div>

        <p className="text-sm text-slate-700 leading-relaxed mb-5">
          Visualização de época para <strong>{domain}</strong> no contexto da <strong>{era.title}</strong> (
          {era.startYear}–{era.endYear}). Para ver a captura HTML exata gravada pelos robôs do Internet Archive, alterne
          para a aba <strong>Arquivo Real (Wayback)</strong> acima.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3 bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-bold text-slate-900">Padrão Técnico de {year}</div>
            <p className="text-slate-600">Velocidade: {era.connectionSpeed}</p>
            <p className="text-slate-600">Resolução: {era.screenResolution}</p>
            <p className="text-slate-600">Tecnologias: {era.keyTech.slice(0, 3).join(', ')}</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 space-y-1">
            <div className="font-bold text-slate-900">Navegar em sites da época</div>
            <div className="flex flex-wrap gap-2 pt-1">
              {era.popularSites.map((site) => (
                <button
                  key={site.url}
                  type="button"
                  onClick={() => onNavigate(site.url)}
                  className="text-blue-700 underline hover:text-blue-900 cursor-pointer"
                >
                  {site.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
