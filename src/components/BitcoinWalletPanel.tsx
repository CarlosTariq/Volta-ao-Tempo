import {useEffect, useMemo, useState} from 'react';
import type {User} from 'firebase/auth';
import {signInWithPopup, signOut} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Copy,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import {formatDatePtBr} from '../data/historicalEras';
import {OperationType, auth, db, googleProvider, handleFirestoreError} from '../firebase';
import type {CryptoCoinSnapshot, WalletData, WalletTransaction} from '../types/timeMachine';
import {buildAddressMatrix, generateDemoBtcAddress, generateSafeTxId} from '../utils/btcWallet';

interface BitcoinWalletPanelProps {
  user: User | null;
  authReady: boolean;
  selectedDate: string;
  btcSnapshot: CryptoCoinSnapshot | undefined;
  usdToBrlLive: number;
}

function formatBrl(val: number): string {
  return `R$ ${val.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

function formatBtc(val: number): string {
  return `${val.toLocaleString('pt-BR', {minimumFractionDigits: 6, maximumFractionDigits: 8})} BTC`;
}

export function BitcoinWalletPanel({
  user,
  authReady,
  selectedDate,
  btcSnapshot,
  usdToBrlLive,
}: BitcoinWalletPanelProps) {
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  // Order form state
  const [orderSide, setOrderSide] = useState<'BUY' | 'SELL'>('BUY');
  const [priceMode, setPriceMode] = useState<'LIVE' | 'HISTORICAL'>('LIVE');
  const [orderAmountInput, setOrderAmountInput] = useState<string>('1000');

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const liveBtcPriceBrl = useMemo(() => {
    if (btcSnapshot?.currentPriceBrl && btcSnapshot.currentPriceBrl > 0) {
      return btcSnapshot.currentPriceBrl;
    }
    if (btcSnapshot?.currentPriceUsd && btcSnapshot.currentPriceUsd > 0) {
      return btcSnapshot.currentPriceUsd * usdToBrlLive;
    }
    return null;
  }, [btcSnapshot, usdToBrlLive]);

  const liveBtcPriceUsd = btcSnapshot?.currentPriceUsd ?? null;

  const historicalBtcAvailable = Boolean(
    btcSnapshot?.existedOnDate && btcSnapshot?.priceBrlOnDate && btcSnapshot.priceBrlOnDate > 0
  );

  const activeBtcPriceBrl =
    priceMode === 'HISTORICAL' && historicalBtcAvailable
      ? btcSnapshot!.priceBrlOnDate!
      : liveBtcPriceBrl;

  const activeBtcPriceUsd =
    priceMode === 'HISTORICAL' && historicalBtcAvailable
      ? btcSnapshot!.priceUsdOnDate ?? 0
      : liveBtcPriceUsd ?? 0;

  // Listen to user's wallet & transaction ledger when authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setWallet(null);
      setTransactions([]);
      return;
    }

    setLoadingWallet(true);
    const walletPath = `wallets/${user.uid}`;
    const walletRef = doc(db, 'wallets', user.uid);

    const unsubWallet = onSnapshot(
      walletRef,
      async (snap) => {
        if (!snap.exists()) {
          // Initialize personal demo BTC wallet on first visit
          const initialWallet: WalletData = {
            ownerId: user.uid,
            btcAddress: generateDemoBtcAddress(),
            networkMode: 'Simulado (Portfólio Demo)',
            fiatBalanceBrl: 50000,
            btcBalance: 0,
            totalInvestedBrl: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          try {
            await setDoc(walletRef, initialWallet);
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, walletPath);
          }
          return;
        }
        setWallet(snap.data() as WalletData);
        setLoadingWallet(false);
      },
      (error) => {
        setLoadingWallet(false);
        handleFirestoreError(error, OperationType.GET, walletPath);
      }
    );

    const txPath = `wallets/${user.uid}/transactions`;
    const txQuery = query(
      collection(db, 'wallets', user.uid, 'transactions'),
      where('ownerId', '==', user.uid),
      limit(50)
    );

    const unsubTx = onSnapshot(
      txQuery,
      (snap) => {
        const list: WalletTransaction[] = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<WalletTransaction, 'id'>),
          }))
          .sort((a, b) => {
            const toMs = (ts: unknown): number => {
              if (ts && typeof ts === 'object' && 'toMillis' in ts && typeof (ts as {toMillis: () => number}).toMillis === 'function') {
                return (ts as {toMillis: () => number}).toMillis();
              }
              return Date.now();
            };
            return toMs(b.createdAt) - toMs(a.createdAt);
          });
        setTransactions(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, txPath);
      }
    );

    return () => {
      unsubWallet();
      unsubTx();
    };
  }, [authReady, user]);

  const handleSignIn = async () => {
    setActionError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setActionError('Não foi possível concluir o login com o Google. Tente novamente.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleCopyAddress = async () => {
    if (!wallet?.btcAddress) return;
    try {
      await navigator.clipboard.writeText(wallet.btcAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDepositDemoBrl = async () => {
    if (!user || !wallet || submitting) return;
    setSubmitting(true);
    setActionError(null);
    setActionNotice(null);

    const depositBrl = 10000;
    const nextFiat = Number((wallet.fiatBalanceBrl + depositBrl).toFixed(2));
    const txId = generateSafeTxId();
    const batch = writeBatch(db);

    batch.update(doc(db, 'wallets', user.uid), {
      fiatBalanceBrl: nextFiat,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'wallets', user.uid, 'transactions', txId), {
      ownerId: user.uid,
      type: 'DEPOSIT',
      btcAmount: 0,
      fiatAmountBrl: depositBrl,
      btcPriceBrl: liveBtcPriceBrl ?? 0,
      btcPriceUsd: liveBtcPriceUsd ?? 0,
      executionMode: 'LIVE',
      referenceDate: todayIso,
      createdAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      setActionNotice('Depósito simulado de R$ 10.000,00 adicionado à sua carteira.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `wallets/${user.uid}`);
    } finally {
      setSubmitting(false);
    }
  };

  const parsedInput = Number(orderAmountInput.replace(',', '.'));
  const validInput = Number.isFinite(parsedInput) && parsedInput > 0;

  const estimatedBtcForBuy =
    orderSide === 'BUY' && validInput && activeBtcPriceBrl && activeBtcPriceBrl > 0
      ? parsedInput / activeBtcPriceBrl
      : 0;

  const estimatedBrlForSell =
    orderSide === 'SELL' && validInput && activeBtcPriceBrl && activeBtcPriceBrl > 0
      ? parsedInput * activeBtcPriceBrl
      : 0;

  const handleExecuteOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !wallet || submitting) return;
    setActionError(null);
    setActionNotice(null);

    if (!activeBtcPriceBrl || activeBtcPriceBrl <= 0) {
      setActionError('Cotação do Bitcoin indisponível no momento.');
      return;
    }

    if (!validInput) {
      setActionError('Informe um valor válido maior que zero.');
      return;
    }

    const mode: 'LIVE' | 'HISTORICAL' =
      priceMode === 'HISTORICAL' && historicalBtcAvailable ? 'HISTORICAL' : 'LIVE';
    const refDate = mode === 'HISTORICAL' ? selectedDate : todayIso;

    if (orderSide === 'BUY') {
      const spendBrl = Number(parsedInput.toFixed(2));
      if (spendBrl <= 0) {
        setActionError('O valor mínimo de compra é R$ 0,01.');
        return;
      }
      if (spendBrl > wallet.fiatBalanceBrl) {
        setActionError('Saldo em R$ insuficiente. Use o botão de depósito simulado.');
        return;
      }
      const boughtBtc = Number((spendBrl / activeBtcPriceBrl).toFixed(8));
      if (boughtBtc <= 0) {
        setActionError('Valor muito pequeno para converter em satoshis.');
        return;
      }

      const nextFiat = Number((wallet.fiatBalanceBrl - spendBrl).toFixed(2));
      const nextBtc = Number((wallet.btcBalance + boughtBtc).toFixed(8));
      const nextInvested = Number((wallet.totalInvestedBrl + spendBrl).toFixed(2));

      setSubmitting(true);
      const txId = generateSafeTxId();
      const batch = writeBatch(db);

      batch.update(doc(db, 'wallets', user.uid), {
        fiatBalanceBrl: nextFiat,
        btcBalance: nextBtc,
        totalInvestedBrl: nextInvested,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'wallets', user.uid, 'transactions', txId), {
        ownerId: user.uid,
        type: 'BUY',
        btcAmount: boughtBtc,
        fiatAmountBrl: spendBrl,
        btcPriceBrl: Number(activeBtcPriceBrl.toFixed(2)),
        btcPriceUsd: Number((activeBtcPriceUsd || 0).toFixed(4)),
        executionMode: mode,
        referenceDate: refDate,
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        setActionNotice(`Compra executada: +${formatBtc(boughtBtc)} por ${formatBrl(spendBrl)}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `wallets/${user.uid}`);
      } finally {
        setSubmitting(false);
      }
    } else {
      // SELL BTC
      const sellBtc = Number(parsedInput.toFixed(8));
      if (sellBtc <= 0 || sellBtc > wallet.btcBalance) {
        setActionError('Saldo de BTC insuficiente para esta venda.');
        return;
      }
      const proceedsBrl = Number((sellBrlClamp(sellBtc * activeBtcPriceBrl)).toFixed(2));
      const sellRatio = wallet.btcBalance > 0 ? sellBtc / wallet.btcBalance : 0;
      const nextBtc = Number(Math.max(0, wallet.btcBalance - sellBtc).toFixed(8));
      const nextFiat = Number((wallet.fiatBalanceBrl + proceedsBrl).toFixed(2));
      const nextInvested =
        nextBtc === 0
          ? 0
          : Number(Math.max(0, wallet.totalInvestedBrl * (1 - sellRatio)).toFixed(2));

      setSubmitting(true);
      const txId = generateSafeTxId();
      const batch = writeBatch(db);

      batch.update(doc(db, 'wallets', user.uid), {
        fiatBalanceBrl: nextFiat,
        btcBalance: nextBtc,
        totalInvestedBrl: nextInvested,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'wallets', user.uid, 'transactions', txId), {
        ownerId: user.uid,
        type: 'SELL',
        btcAmount: sellBtc,
        fiatAmountBrl: proceedsBrl,
        btcPriceBrl: Number(activeBtcPriceBrl.toFixed(2)),
        btcPriceUsd: Number((activeBtcPriceUsd || 0).toFixed(4)),
        executionMode: mode,
        referenceDate: refDate,
        createdAt: serverTimestamp(),
      });

      try {
        await batch.commit();
        setActionNotice(`Venda executada: -${formatBtc(sellBtc)} por ${formatBrl(proceedsBrl)}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `wallets/${user.uid}`);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const matrix = useMemo(
    () => (wallet?.btcAddress ? buildAddressMatrix(wallet.btcAddress) : []),
    [wallet?.btcAddress]
  );

  const currentPortfolioValueBrl =
    wallet && liveBtcPriceBrl ? wallet.btcBalance * liveBtcPriceBrl : 0;
  const unrealizedPnlBrl =
    wallet && liveBtcPriceBrl ? currentPortfolioValueBrl - wallet.totalInvestedBrl : 0;
  const avgPriceBrl =
    wallet && wallet.btcBalance > 0 ? wallet.totalInvestedBrl / wallet.btcBalance : 0;

  if (!authReady) {
    return (
      <div className="border border-slate-800 rounded-xl bg-[#121824] p-10 text-center text-sm text-slate-400">
        Verificando sessão da carteira...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="border border-slate-800 rounded-xl bg-[#121824] p-8 sm:p-12 max-w-2xl mx-auto text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center mx-auto text-amber-400">
          <Wallet className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-white">Sua Carteira Bitcoin no CronoNavegador</h2>
          <p className="text-sm text-slate-300 leading-relaxed max-w-lg mx-auto">
            Entre com sua conta Google para gerar seu endereço Bitcoin exclusivo (<span className="font-mono text-amber-300">bc1q...</span>),
            receber <strong>R$ 50.000,00 em saldo simulado</strong> e comprar BTC tanto no preço atual quanto nas datas históricas da Máquina do Tempo.
          </p>
        </div>
        {actionError && <p className="text-xs text-rose-400">{actionError}</p>}
        <div className="pt-2">
          <button
            type="button"
            onClick={handleSignIn}
            className="px-6 py-3 text-sm font-semibold bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer"
          >
            Entrar com Google e Criar Carteira
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Ambiente simulado de portfólio · Nenhum valor financeiro real é movimentado ou custodiado na blockchain principal.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Demo Environment Transparency Notice */}
      <div className="border border-slate-800 rounded-xl bg-[#121824] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            <strong>Carteira Simulada (Portfólio Demo):</strong> saldo e compras salvos na sua conta com cotações reais, sem movimentação de dinheiro real.
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="truncate max-w-[200px]">{user.email}</span>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {loadingWallet || !wallet ? (
        <div className="border border-slate-800 rounded-xl bg-[#121824] p-8 flex items-center justify-center gap-2 text-sm text-slate-400">
          <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
          <span>Carregando sua carteira Bitcoin...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Wallet Address, Balances & QR */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                <div className="space-y-2 flex-1 min-w-0">
                  <div className="text-xs text-slate-400">Seu Endereço Bitcoin</div>
                  <div className="flex items-center gap-2 bg-[#0B0F17] border border-slate-800 rounded-lg px-3 py-2">
                    <code className="text-xs font-mono text-amber-300 truncate flex-1">
                      {wallet.btcAddress}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-800 text-slate-200 rounded hover:bg-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                  <div className="text-xs text-slate-500">
                    Formato Bech32 SegWit · Uso exclusivo no simulador CronoNavegador
                  </div>
                </div>

                {/* Deterministic Visual QR */}
                {matrix.length > 0 && (
                  <div className="bg-white p-2 rounded-lg shrink-0 w-24 h-24 self-start">
                    <svg viewBox="0 0 15 15" className="w-full h-full shape-rendering-crispEdges">
                      {matrix.map((row, r) =>
                        row.map((on, c) =>
                          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0B0F17" /> : null
                        )
                      )}
                    </svg>
                  </div>
                )}
              </div>

              {/* Balances Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-800 sm:divide-x sm:divide-slate-800">
                <div className="sm:pr-4">
                  <div className="text-xs text-slate-400">Saldo em Bitcoin</div>
                  <div className="text-xl font-mono tabular-nums font-bold text-white mt-1">
                    {formatBtc(wallet.btcBalance)}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                    ≈ {formatBrl(currentPortfolioValueBrl)} hoje
                  </div>
                </div>

                <div className="sm:px-4">
                  <div className="text-xs text-slate-400">Saldo Disponível (BRL)</div>
                  <div className="text-xl font-mono tabular-nums font-bold text-white mt-1">
                    {formatBrl(wallet.fiatBalanceBrl)}
                  </div>
                  <button
                    type="button"
                    onClick={handleDepositDemoBrl}
                    disabled={submitting}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar R$ 10.000</span>
                  </button>
                </div>

                <div className="sm:pl-4">
                  <div className="text-xs text-slate-400">Resultado Atual</div>
                  <div
                    className={`text-xl font-mono tabular-nums font-bold mt-1 ${
                      unrealizedPnlBrl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {unrealizedPnlBrl >= 0 ? '+' : ''}
                    {formatBrl(unrealizedPnlBrl)}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-400 mt-0.5">
                    Preço médio: {avgPriceBrl > 0 ? formatBrl(avgPriceBrl) : '—'}
                  </div>
                </div>
              </div>
            </div>

            {/* Transaction Ledger */}
            <div className="border border-slate-800 rounded-xl bg-[#121824] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
                <h3 className="text-base font-semibold text-white">Histórico da Carteira</h3>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {transactions.length} operações
                </span>
              </div>

              {transactions.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-400">
                  Nenhuma compra registrada ainda. Use o formulário ao lado para comprar seus primeiros satoshis.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-xs text-slate-400 bg-[#0E141F]">
                        <th className="py-2.5 px-4">Operação</th>
                        <th className="py-2.5 px-4">Ref. Cotação</th>
                        <th className="py-2.5 px-4 text-right">Quantidade</th>
                        <th className="py-2.5 px-4 text-right">Total (BRL)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70 text-xs">
                      {transactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-slate-800/30">
                          <td className="py-3 px-4 font-medium text-slate-200">
                            <span className="inline-flex items-center gap-1.5">
                              {tx.type === 'BUY' ? (
                                <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400" />
                              ) : tx.type === 'SELL' ? (
                                <ArrowUpRight className="w-3.5 h-3.5 text-rose-400" />
                              ) : (
                                <Plus className="w-3.5 h-3.5 text-amber-400" />
                              )}
                              <span>
                                {tx.type === 'BUY' ? 'Compra BTC' : tx.type === 'SELL' ? 'Venda BTC' : 'Depósito BRL'}
                              </span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-mono tabular-nums">
                            {tx.type === 'DEPOSIT'
                              ? 'Saldo demo'
                              : `${tx.executionMode === 'HISTORICAL' ? 'Época' : 'Atual'} · ${formatDatePtBr(tx.referenceDate)}`}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                            {tx.type === 'DEPOSIT'
                              ? '—'
                              : `${tx.type === 'BUY' ? '+' : '-'}${tx.btcAmount.toLocaleString('pt-BR', {maximumFractionDigits: 8})} BTC`}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-white">
                            {formatBrl(tx.fiatAmountBrl)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Buy / Sell BTC Order Ticket */}
          <div className="lg:col-span-5">
            <form
              onSubmit={handleExecuteOrder}
              className="border border-slate-800 rounded-xl bg-[#121824] p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-lg font-semibold text-white">Negociar Bitcoin</h3>
                <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSide('BUY');
                      setOrderAmountInput('1000');
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      orderSide === 'BUY'
                        ? 'bg-emerald-500 text-slate-950 font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Comprar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderSide('SELL');
                      setOrderAmountInput(wallet.btcBalance > 0 ? String(wallet.btcBalance) : '0.01');
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                      orderSide === 'SELL'
                        ? 'bg-rose-500 text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Vender
                  </button>
                </div>
              </div>

              {/* Live Price vs Historical Date Price Selector */}
              <div className="space-y-2">
                <div className="text-xs text-slate-400">Cotação usada na ordem</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPriceMode('LIVE')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      priceMode === 'LIVE'
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">Preço Atual</div>
                    <div className="text-xs font-mono tabular-nums text-amber-400 mt-1">
                      {liveBtcPriceBrl ? formatBrl(liveBtcPriceBrl) : 'Indisponível'}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={!historicalBtcAvailable}
                    onClick={() => setPriceMode('HISTORICAL')}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      priceMode === 'HISTORICAL' && historicalBtcAvailable
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-semibold">Em {formatDatePtBr(selectedDate)}</div>
                    <div className="text-xs font-mono tabular-nums text-amber-400 mt-1">
                      {historicalBtcAvailable
                        ? formatBrl(btcSnapshot!.priceBrlOnDate!)
                        : 'Sem cotação'}
                    </div>
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <label htmlFor="btc-order-input">
                    {orderSide === 'BUY' ? 'Valor da compra (BRL)' : 'Quantidade para vender (BTC)'}
                  </label>
                  <span className="font-mono tabular-nums">
                    Disp:{' '}
                    {orderSide === 'BUY'
                      ? formatBrl(wallet.fiatBalanceBrl)
                      : formatBtc(wallet.btcBalance)}
                  </span>
                </div>

                <input
                  id="btc-order-input"
                  type="number"
                  min="0"
                  step="any"
                  value={orderAmountInput}
                  onChange={(e) => setOrderAmountInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-base font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-lg text-white focus:outline-none focus:border-amber-500"
                />

                {/* Quick Presets */}
                {orderSide === 'BUY' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {[500, 1000, 5000, Math.floor(wallet.fiatBalanceBrl)].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setOrderAmountInput(String(Math.max(0, preset)))}
                        className="px-2.5 py-1 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-800 text-slate-300 rounded hover:border-slate-700 cursor-pointer"
                      >
                        {idx === 3 ? 'Máx' : formatBrl(preset)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {[0.25, 0.5, 1].map((ratio) => (
                      <button
                        key={ratio}
                        type="button"
                        onClick={() =>
                          setOrderAmountInput(String(Number((wallet.btcBalance * ratio).toFixed(8))))
                        }
                        className="px-2.5 py-1 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-800 text-slate-300 rounded hover:border-slate-700 cursor-pointer"
                      >
                        {ratio * 100}%
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Conversion Preview */}
              <div className="p-3.5 bg-[#0B0F17] border border-slate-800 rounded-lg space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-slate-400">
                  <span>{orderSide === 'BUY' ? 'Você receberá' : 'Você receberá em BRL'}</span>
                  <span className="font-mono tabular-nums text-sm font-semibold text-white">
                    {orderSide === 'BUY'
                      ? formatBtc(estimatedBtcForBuy)
                      : formatBrl(estimatedBrlForSell)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-500 font-mono tabular-nums">
                  <span>Cotação unitária</span>
                  <span>{activeBtcPriceBrl ? formatBrl(activeBtcPriceBrl) : '—'}</span>
                </div>
              </div>

              {actionError && <div className="text-xs text-rose-400">{actionError}</div>}
              {actionNotice && <div className="text-xs text-emerald-400">{actionNotice}</div>}

              <button
                type="submit"
                disabled={submitting || !activeBtcPriceBrl}
                className={`w-full py-3 text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  orderSide === 'BUY'
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-rose-500 text-white hover:bg-rose-400'
                }`}
              >
                {submitting
                  ? 'Registrando operação...'
                  : orderSide === 'BUY'
                    ? 'Confirmar Compra de BTC'
                    : 'Confirmar Venda de BTC'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function sellBrlClamp(val: number): number {
  return Number.isFinite(val) && val > 0 ? val : 0;
}
