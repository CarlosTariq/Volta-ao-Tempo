import type {InternetEra, TimeBookmark} from '../types/timeMachine';

export const TIME_BOOKMARKS: TimeBookmark[] = [
  {
    id: 'web1-1996',
    date: '1996-12-20',
    label: 'Web 1.0 (1996)',
    summary: 'Diretórios estáticos, tabelas HTML e conexão discada.',
    featuredUrl: 'yahoo.com',
  },
  {
    id: 'dotcom-1999',
    date: '1999-11-10',
    label: 'Google Beta (1999)',
    summary: 'Auge da bolha pontocom e início da busca minimalista.',
    featuredUrl: 'google.com',
  },
  {
    id: 'web2-2006',
    date: '2006-07-15',
    label: 'YouTube & Web 2.0 (2006)',
    summary: 'Vídeos em Flash, Wikipédia em expansão e Orkut no Brasil.',
    featuredUrl: 'youtube.com',
  },
  {
    id: 'btc-genesis-2009',
    date: '2009-01-03',
    label: 'Gênese Bitcoin (2009)',
    summary: 'Satoshi Nakamoto minera o Bloco 0 da rede Bitcoin.',
    featuredUrl: 'bitcoin.org',
    featuredCoin: 'BTC',
  },
  {
    id: 'pizza-day-2010',
    date: '2010-05-22',
    label: 'Pizza Day (2010)',
    summary: '10.000 BTC trocados por duas pizzas na primeira compra real.',
    featuredUrl: 'bitcoin.org',
    featuredCoin: 'BTC',
  },
  {
    id: 'btc-1k-2013',
    date: '2013-11-29',
    label: 'BTC a US$ 1.000 (2013)',
    summary: 'Bitcoin rompe mil dólares pela primeira vez na história.',
    featuredUrl: 'reddit.com',
    featuredCoin: 'BTC',
  },
  {
    id: 'ico-boom-2017',
    date: '2017-12-17',
    label: 'Febre Cripto (2017)',
    summary: 'Bitcoin perto de US$ 20 mil e explosão do Ethereum e ICOs.',
    featuredUrl: 'ethereum.org',
    featuredCoin: 'ETH',
  },
  {
    id: 'bull-2021',
    date: '2021-11-10',
    label: 'Bull Run & NFTs (2021)',
    summary: 'Pico histórico de 2021 com DeFi, NFTs e Solana em alta.',
    featuredUrl: 'solana.com',
    featuredCoin: 'SOL',
  },
  {
    id: 'halving-2024',
    date: '2024-04-20',
    label: '4º Halving (2024)',
    summary: 'Recompensa por bloco do Bitcoin cai para 3,125 BTC.',
    featuredUrl: 'bitcoin.org',
    featuredCoin: 'BTC',
  },
];

export const QUICK_SITES: Array<{label: string; url: string; minYear?: number}> = [
  {label: 'Google', url: 'google.com', minYear: 1998},
  {label: 'YouTube', url: 'youtube.com', minYear: 2005},
  {label: 'Wikipedia', url: 'wikipedia.org', minYear: 2001},
  {label: 'Bitcoin.org', url: 'bitcoin.org', minYear: 2009},
  {label: 'Apple', url: 'apple.com', minYear: 1996},
  {label: 'UOL', url: 'uol.com.br', minYear: 1996},
  {label: 'Mercado Livre', url: 'mercadolivre.com.br', minYear: 1999},
  {label: 'NY Times', url: 'nytimes.com', minYear: 1996},
  {label: 'Yahoo!', url: 'yahoo.com', minYear: 1995},
  {label: 'Ethereum', url: 'ethereum.org', minYear: 2015},
];

export const INTERNET_ERAS: InternetEra[] = [
  {
    id: 'web-1',
    startYear: 1995,
    endYear: 1999,
    title: 'Era Discada & Portais Web 1.0',
    subtitle: 'Páginas estáticas construídas em tabelas, contadores de visitas e modems de 56 kbps.',
    connectionSpeed: '28,8 – 56 kbps (Linha discada)',
    dominantBrowser: 'Netscape Navigator / Internet Explorer 4',
    screenResolution: '800 × 600 px (Monitor CRT)',
    globalUsers: '~150 milhões de pessoas',
    brazilUsers: '~3,5 milhões de pessoas',
    keyTech: ['HTML 3.2', 'Tabelas de layout', 'GIFs animados', 'Frameset', 'Java Applets'],
    milestones: [
      'Acesso residencial exigia conectar após a meia-noite ou nos fins de semana para pagar pulso único.',
      'Portais como Yahoo!, Cadê? e UOL organizavam toda a web em diretórios manuais.',
      'ICQ e mIRC dominavam as conversas em tempo real antes das redes sociais.',
    ],
    popularSites: [
      {label: 'Yahoo! Diretório', url: 'yahoo.com'},
      {label: 'UOL Brasil', url: 'uol.com.br'},
      {label: 'Apple (anos 90)', url: 'apple.com'},
      {label: 'Google Beta', url: 'google.com'},
    ],
    chromeStyle: 'retro',
  },
  {
    id: 'dotcom-broadband',
    startYear: 2000,
    endYear: 2004,
    title: 'Pós-Bolha Dot-Com & Banda Larga Inicial',
    subtitle: 'Chegada do ADSL residencial, blogs pessoais, MP3 P2P e nascimento da Wikipédia.',
    connectionSpeed: '256 – 512 kbps (ADSL / Cabo)',
    dominantBrowser: 'Internet Explorer 6 (90%+ de mercado)',
    screenResolution: '1024 × 768 px',
    globalUsers: '~750 milhões de pessoas',
    brazilUsers: '~22 milhões de pessoas',
    keyTech: ['Macromedia Flash', 'CSS 2.0', 'PHP / ASP clássico', 'RSS Feeds', 'MP3 P2P'],
    milestones: [
      'Wikipédia é lançada em 2001 e substitui enciclopédias físicas rapidamente.',
      'MSN Messenger e Fotolog tornam-se parte da rotina diária dos jovens.',
      'Orkut é lançado em janeiro de 2004 e conquista o Brasil com comunidades temáticas.',
    ],
    popularSites: [
      {label: 'Wikipedia', url: 'wikipedia.org'},
      {label: 'Google', url: 'google.com'},
      {label: 'Mercado Livre', url: 'mercadolivre.com.br'},
      {label: 'NY Times', url: 'nytimes.com'},
    ],
    chromeStyle: 'retro',
  },
  {
    id: 'web-2',
    startYear: 2005,
    endYear: 2009,
    title: 'Web 2.0, Vídeo Online & Gênese do Bitcoin',
    subtitle: 'Conteúdo gerado por usuários, AJAX dinâmico, smartphones e o lançamento da primeira criptomoeda.',
    connectionSpeed: '2 – 8 Mbps (Banda larga ADSL2)',
    dominantBrowser: 'Internet Explorer 7 / Mozilla Firefox',
    screenResolution: '1280 × 800 px',
    globalUsers: '~1,7 bilhão de pessoas',
    brazilUsers: '~68 milhões de pessoas',
    keyTech: ['AJAX', 'jQuery', 'Flash Video (FLV)', 'OAuth', 'SHA-256 / Blockchain'],
    milestones: [
      'YouTube surge em 2005 e populariza o streaming de vídeo no navegador.',
      'iPhone (2007) inaugura a navegação mobile completa fora do desktop.',
      'Em 31/10/2008 Satoshi Nakamoto publica o whitepaper do Bitcoin; a rede nasce em 03/01/2009.',
    ],
    popularSites: [
      {label: 'YouTube', url: 'youtube.com'},
      {label: 'Bitcoin.org', url: 'bitcoin.org'},
      {label: 'Wikipedia', url: 'wikipedia.org'},
      {label: 'Apple (iPhone)', url: 'apple.com'},
    ],
    chromeStyle: 'web2',
  },
  {
    id: 'mobile-html5',
    startYear: 2010,
    endYear: 2014,
    title: 'Era Mobile, HTML5 & Primeiras Altcoins',
    subtitle: 'Fim gradual do Flash, layouts responsivos, redes sociais em massa e primeiras corretoras cripto.',
    connectionSpeed: '10 – 35 Mbps (Cabo / 4G inicial)',
    dominantBrowser: 'Google Chrome assume a liderança',
    screenResolution: '1366 × 768 px & Smartphones',
    globalUsers: '~2,9 bilhões de pessoas',
    brazilUsers: '~108 milhões de pessoas',
    keyTech: ['HTML5', 'CSS3', 'Design Responsivo', 'WebSockets', 'Proof-of-Work'],
    milestones: [
      'Em 22/05/2010 ocorre o Bitcoin Pizza Day: 10.000 BTC por duas pizzas.',
      'Litecoin (2011), XRP (2012) e Dogecoin (2013) inauguram o ecossistema de altcoins.',
      'Bitcoin rompe US$ 1.000 pela primeira vez no final de 2013 em meio à cobertura global da mídia.',
    ],
    popularSites: [
      {label: 'Reddit', url: 'reddit.com'},
      {label: 'Bitcoin.org', url: 'bitcoin.org'},
      {label: 'YouTube', url: 'youtube.com'},
      {label: 'Google', url: 'google.com'},
    ],
    chromeStyle: 'web2',
  },
  {
    id: 'spa-ico',
    startYear: 2015,
    endYear: 2019,
    title: 'Aplicações SPA, Streaming 4K & Contratos Inteligentes',
    subtitle: 'Web dominada por frameworks JavaScript, HTTPS universal e a chegada do Ethereum.',
    connectionSpeed: '50 – 150 Mbps (Fibra Óptica)',
    dominantBrowser: 'Google Chrome / Safari Mobile',
    screenResolution: '1920 × 1080 px (Full HD)',
    globalUsers: '~4,3 bilhões de pessoas',
    brazilUsers: '~145 milhões de pessoas',
    keyTech: ['React / SPA', 'HTTPS / Let’s Encrypt', 'Ethereum EVM', 'Smart Contracts', 'HTTP/2'],
    milestones: [
      'Ethereum entra no ar em julho de 2015 e possibilita tokens programáveis e aplicações descentralizadas.',
      'Em dezembro de 2017 o Bitcoin chega perto de US$ 20.000 e criptomoedas entram no debate popular.',
      'Criptografia HTTPS passa a ser padrão em praticamente toda a web aberta.',
    ],
    popularSites: [
      {label: 'Ethereum.org', url: 'ethereum.org'},
      {label: 'YouTube', url: 'youtube.com'},
      {label: 'Wikipedia', url: 'wikipedia.org'},
      {label: 'Mercado Livre', url: 'mercadolivre.com.br'},
    ],
    chromeStyle: 'modern',
  },
  {
    id: 'modern-web3-ai',
    startYear: 2020,
    endYear: 2026,
    title: 'Fibra Gigabit, DeFi, ETFs & Web com IA',
    subtitle: 'Aplicações em tempo real, cripto institucionalizada, 5G e interfaces multimodais.',
    connectionSpeed: '300 – 1.000 Mbps (Fibra / 5G)',
    dominantBrowser: 'Chrome / Edge / Safari',
    screenResolution: '1920 × 1080 / 4K Retina',
    globalUsers: '~5,5 bilhões de pessoas',
    brazilUsers: '~185 milhões de pessoas',
    keyTech: ['WebAssembly', 'HTTP/3', 'DeFi & Layer 2', 'Proof-of-Stake', 'Modelos Multimodais'],
    milestones: [
      'DeFi, NFTs e redes de alta vazão como Solana impulsionam o ciclo de 2021.',
      'Ethereum conclui o The Merge (2022), migrando de Proof-of-Work para Proof-of-Stake.',
      'ETFs à vista de Bitcoin nos EUA (2024) e o 4º Halving consolidam o mercado cripto institucional.',
    ],
    popularSites: [
      {label: 'Solana', url: 'solana.com'},
      {label: 'Bitcoin.org', url: 'bitcoin.org'},
      {label: 'Ethereum.org', url: 'ethereum.org'},
      {label: 'Apple', url: 'apple.com'},
    ],
    chromeStyle: 'modern',
  },
];

export function getEraForYear(year: number): InternetEra {
  const found = INTERNET_ERAS.find((era) => year >= era.startYear && year <= era.endYear);
  if (found) return found;
  if (year < 1995) return INTERNET_ERAS[0];
  return INTERNET_ERAS[INTERNET_ERAS.length - 1];
}

export function formatDatePtBr(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
