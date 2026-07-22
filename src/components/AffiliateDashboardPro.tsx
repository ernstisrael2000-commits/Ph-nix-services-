import React, { useState, useEffect, useRef } from 'react';
import {
  useAffiliateData,
  useAffiliateWithdrawals,
  useNotifications,
  markNotificationAsRead,
  getAffiliateLevelInfo,
  useCommissions,
  submitWithdrawal,
} from '../services/affiliateService';
import { useSettings } from '../services/parcelService';
import { Affiliate, WithdrawalRequest, AffiliateNotification, Commission } from '../types';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Wallet, Users, TrendingUp, LogOut, Bell, Copy, CheckCircle2,
  ArrowDownToLine, ArrowUpFromLine, Clock, XCircle, ChevronRight,
  Shield, Star, Award, Loader2, RefreshCw, Check, AlertCircle,
  CreditCard, Banknote, Phone, BarChart3, Gift, Zap, X,
  ChevronDown, ChevronUp, ExternalLink, Share2, Eye, EyeOff,
  BadgeCheck, TrendingDown, Calendar, Hash, User,
} from 'lucide-react';

// ─── Constants ───────────────────────────────────────────────────────────────

const LEVEL_CONFIG: Record<string, { color: string; bg: string; border: string; icon: React.ReactNode; gradient: string }> = {
  Bronze: {
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-300',
    icon: <Award className="h-3.5 w-3.5" />,
    gradient: 'from-amber-500 to-orange-600',
  },
  Silver: {
    color: 'text-slate-600',
    bg: 'bg-slate-100',
    border: 'border-slate-300',
    icon: <Award className="h-3.5 w-3.5" />,
    gradient: 'from-slate-400 to-slate-600',
  },
  Gold: {
    color: 'text-yellow-600',
    bg: 'bg-yellow-50',
    border: 'border-yellow-400',
    icon: <Star className="h-3.5 w-3.5" />,
    gradient: 'from-yellow-400 to-amber-500',
  },
  Elite: {
    color: 'text-violet-700',
    bg: 'bg-violet-50',
    border: 'border-violet-400',
    icon: <Zap className="h-3.5 w-3.5" />,
    gradient: 'from-violet-500 to-purple-700',
  },
  VIP: {
    color: 'text-emerald-700',
    bg: 'bg-emerald-50',
    border: 'border-emerald-400',
    icon: <Shield className="h-3.5 w-3.5" />,
    gradient: 'from-emerald-500 to-teal-600',
  },
};

const COMMISSION_STATUS: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending:   { label: 'En attente',  color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200',   icon: <Clock className="h-3 w-3" /> },
  validated: { label: 'Validée',     color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: <CheckCircle2 className="h-3 w-3" /> },
  cancelled: { label: 'Annulée',     color: 'text-red-600',     bg: 'bg-red-50 border-red-200',         icon: <XCircle className="h-3 w-3" /> },
};

const WITHDRAWAL_STATUS: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending:   { label: 'En attente',  color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200',    icon: <Clock className="h-3 w-3" /> },
  approved:  { label: 'Approuvé',    color: 'text-blue-700',    bg: 'bg-blue-50 border-blue-200',      icon: <CheckCircle2 className="h-3 w-3" /> },
  paid:      { label: 'Payé',        color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200', icon: <BadgeCheck className="h-3 w-3" /> },
  rejected:  { label: 'Refusé',      color: 'text-red-600',     bg: 'bg-red-50 border-red-200',         icon: <XCircle className="h-3 w-3" /> },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-white/20 rounded-lg ${className}`} />;
}

function StatusBadge({ status, map }: { status: string; map: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> }) {
  const cfg = map[status] || { label: status, color: 'text-gray-600', bg: 'bg-gray-50 border-gray-200', icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${cfg.bg} ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

// ─── Wallet Card ─────────────────────────────────────────────────────────────

function WalletCard({
  affiliate,
  onWithdraw,
  loading,
}: {
  affiliate: Affiliate | null;
  onWithdraw: () => void;
  loading: boolean;
}) {
  const [hidden, setHidden] = useState(false);
  const lvl = affiliate?.level ?? 'Bronze';
  const cfg = LEVEL_CONFIG[lvl] ?? LEVEL_CONFIG.Bronze;

  const available = affiliate?.commissionBalance ?? affiliate?.balance ?? 0;
  const pending   = affiliate?.directRevenue
    ? Math.max(0, (affiliate.totalEarnings ?? 0) - (affiliate.commissionBalance ?? affiliate.balance ?? 0) - (affiliate.totalWithdrawn ?? 0))
    : 0;
  const totalEarned    = affiliate?.totalEarnings ?? 0;
  const totalWithdrawn = affiliate?.totalWithdrawn ?? 0;

  return (
    <div className={`relative rounded-2xl overflow-hidden bg-gradient-to-br ${cfg.gradient} p-[1px] shadow-xl`}>
      <div className="rounded-2xl bg-gradient-to-br from-gray-900 to-gray-800 p-5 sm:p-6">
        {/* Top row */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-white/60 text-xs font-medium uppercase tracking-widest mb-1">Wallet Commissions</p>
            {loading ? (
              <Skeleton className="h-9 w-40" />
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-white">
                  {hidden ? '•••••' : `$${available.toFixed(2)}`}
                </span>
                <span className="text-white/40 text-sm">USD</span>
              </div>
            )}
            <p className="text-white/40 text-xs mt-1">Solde disponible pour retrait</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <button
              onClick={() => setHidden(h => !h)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white/60 hover:text-white"
            >
              {hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.border} ${cfg.color} ${cfg.bg}`}>
              {cfg.icon}{lvl}
            </span>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'En attente', value: pending, icon: <Clock className="h-3.5 w-3.5" />, color: 'text-amber-400' },
            { label: 'Total gagné', value: totalEarned, icon: <TrendingUp className="h-3.5 w-3.5" />, color: 'text-emerald-400' },
            { label: 'Retiré', value: totalWithdrawn, icon: <ArrowUpFromLine className="h-3.5 w-3.5" />, color: 'text-blue-400' },
          ].map(({ label, value, icon, color }) => (
            <div key={label} className="bg-white/5 rounded-xl p-3 border border-white/10">
              <div className={`flex items-center gap-1 mb-1 ${color}`}>{icon}<span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span></div>
              <p className="text-white font-bold text-sm">
                {loading ? '…' : hidden ? '•••' : `$${value.toFixed(2)}`}
              </p>
            </div>
          ))}
        </div>

        {/* CTA */}
        <button
          onClick={onWithdraw}
          disabled={loading || available <= 0}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-white text-gray-900 font-bold text-sm hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg"
        >
          <ArrowUpFromLine className="h-4 w-4" />
          Demander un retrait
        </button>
      </div>
    </div>
  );
}

// ─── Commission Table ─────────────────────────────────────────────────────────

function CommissionTable({ commissions, loading }: { commissions: Commission[]; loading: boolean }) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'validated' | 'cancelled'>('all');
  const filtered = filter === 'all' ? commissions : commissions.filter(c => c.status === filter);

  const totalValidated = commissions.filter(c => c.status === 'validated').reduce((s, c) => s + c.commissionAmountUSD, 0);
  const totalPending   = commissions.filter(c => c.status === 'pending').reduce((s, c) => s + c.commissionAmountUSD, 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-500" />
            Commissions
          </h2>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span className="text-emerald-600 font-semibold">${totalValidated.toFixed(2)} validées</span>
            <span className="text-amber-600 font-semibold">${totalPending.toFixed(2)} en attente</span>
          </div>
        </div>
        {/* Filter tabs */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {(['all', 'pending', 'validated', 'cancelled'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                filter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {f === 'all' ? 'Tout' : f === 'pending' ? 'Attente' : f === 'validated' ? 'Validées' : 'Annulées'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-16 text-center">
          <BarChart3 className="h-10 w-10 mx-auto text-gray-200 mb-3" />
          <p className="text-gray-400 text-sm font-medium">Aucune commission trouvée</p>
          <p className="text-gray-300 text-xs mt-1">Les commissions apparaissent après chaque vente validée</p>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-50">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">Service</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">Client / Réf</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wide">Vente</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wide">Commission</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wide">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((c, i) => (
                  <motion.tr
                    key={c.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="hover:bg-gray-50/60 transition-colors"
                  >
                    <td className="px-5 py-3.5 text-gray-500 text-xs whitespace-nowrap">
                      {c.createdAt?.toDate ? format(c.createdAt.toDate(), 'dd MMM yyyy', { locale: fr }) : '—'}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-800 max-w-[140px] truncate">{c.serviceName}</td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{c.clientRef || '—'}</td>
                    <td className="px-4 py-3.5 text-right font-medium text-gray-700">${c.saleAmountUSD.toFixed(2)}</td>
                    <td className="px-4 py-3.5 text-right font-bold text-emerald-600">+${c.commissionAmountUSD.toFixed(2)}</td>
                    <td className="px-4 py-3.5 text-center">
                      <StatusBadge status={c.status} map={COMMISSION_STATUS} />
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="sm:hidden divide-y divide-gray-50">
            {filtered.map((c, i) => (
              <motion.div
                key={c.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.04 }}
                className="px-4 py-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{c.serviceName}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {c.createdAt?.toDate ? format(c.createdAt.toDate(), 'dd MMM yyyy', { locale: fr }) : '—'}
                      {c.clientRef && ` · ${c.clientRef}`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className="text-sm font-bold text-emerald-600">+${c.commissionAmountUSD.toFixed(2)}</span>
                    <StatusBadge status={c.status} map={COMMISSION_STATUS} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Withdrawal Form Modal ────────────────────────────────────────────────────

function WithdrawalModal({
  open,
  onClose,
  affiliate,
  minWithdrawal,
}: {
  open: boolean;
  onClose: () => void;
  affiliate: Affiliate | null;
  minWithdrawal: number;
}) {
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'MonCash' | 'NatCash' | 'Physical'>('MonCash');
  const [accountNumber, setAccountNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const available = affiliate?.commissionBalance ?? affiliate?.balance ?? 0;

  const methodConfig = {
    MonCash:  { icon: <Phone className="h-5 w-5" />,    label: 'MonCash',           color: 'from-red-500 to-rose-600',      hint: 'Numéro MonCash' },
    NatCash:  { icon: <CreditCard className="h-5 w-5" />, label: 'NatCash',          color: 'from-blue-500 to-indigo-600',   hint: 'Numéro NatCash' },
    Physical: { icon: <Banknote className="h-5 w-5" />,  label: 'Virement bancaire', color: 'from-emerald-500 to-teal-600',  hint: 'Numéro de compte bancaire' },
  };

  const amountNum = parseFloat(amount) || 0;
  const error = amountNum > 0
    ? amountNum > available
      ? `Solde insuffisant (max $${available.toFixed(2)})`
      : amountNum < minWithdrawal
        ? `Minimum de retrait : $${minWithdrawal.toFixed(2)}`
        : ''
    : '';

  const handleSubmit = async () => {
    if (!affiliate || error || !amountNum || !accountNumber.trim()) return;
    setSubmitting(true);
    try {
      await submitWithdrawal(affiliate, amountNum, method, accountNumber.trim());
      toast.success('Demande de retrait soumise avec succès !');
      setAmount(''); setAccountNumber('');
      onClose();
    } catch (e: any) {
      toast.error(e.message || 'Erreur lors de la demande de retrait');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          className="relative w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden"
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 350 }}
        >
          {/* Handle bar */}
          <div className="flex justify-center pt-3 pb-1 sm:hidden">
            <div className="w-10 h-1 bg-gray-200 rounded-full" />
          </div>

          <div className="p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-gray-900">Demander un retrait</h3>
              <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Available balance */}
            <div className="bg-gradient-to-br from-indigo-50 to-violet-50 rounded-xl p-4 mb-5 border border-indigo-100">
              <p className="text-xs text-indigo-500 font-semibold uppercase tracking-wide mb-1">Solde disponible</p>
              <p className="text-2xl font-black text-indigo-900">${available.toFixed(2)}</p>
            </div>

            {/* Amount */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Montant (USD)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                <input
                  type="number"
                  min={minWithdrawal}
                  max={available}
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  placeholder={`Min $${minWithdrawal.toFixed(2)}`}
                  className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-xl text-gray-900 font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent"
                />
              </div>
              {error && (
                <p className="flex items-center gap-1 text-xs text-red-500 mt-1.5 font-medium">
                  <AlertCircle className="h-3 w-3" />{error}
                </p>
              )}
              <div className="flex gap-2 mt-2">
                {[25, 50, 75, 100].map(pct => {
                  const val = (available * pct / 100);
                  return val > 0 ? (
                    <button
                      key={pct}
                      onClick={() => setAmount(val.toFixed(2))}
                      className="flex-1 py-1 text-xs font-semibold rounded-lg bg-gray-100 hover:bg-indigo-50 hover:text-indigo-600 text-gray-600 transition-colors"
                    >
                      {pct}%
                    </button>
                  ) : null;
                })}
              </div>
            </div>

            {/* Method */}
            <div className="mb-4">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Méthode de paiement</label>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(methodConfig) as Array<keyof typeof methodConfig>).map(m => {
                  const mc = methodConfig[m];
                  return (
                    <button
                      key={m}
                      onClick={() => setMethod(m)}
                      className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border-2 transition-all text-xs font-semibold ${
                        method === m
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      {mc.icon}
                      {mc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account number */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {methodConfig[method].hint}
              </label>
              <input
                type="text"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                placeholder="Ex: +509 xxxx xxxx"
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-300 focus:border-transparent"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitting || !!error || !amountNum || !accountNumber.trim()}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-bold rounded-xl hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-indigo-200"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpFromLine className="h-4 w-4" />}
              {submitting ? 'Traitement…' : 'Confirmer la demande'}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// ─── Withdrawal History ───────────────────────────────────────────────────────

function WithdrawalHistory({ withdrawals, loading }: { withdrawals: WithdrawalRequest[]; loading: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? withdrawals : withdrawals.slice(0, 4);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
        <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
          <ArrowUpFromLine className="h-4 w-4 text-indigo-500" />
          Historique des retraits
        </h2>
        {withdrawals.length > 0 && (
          <span className="text-xs text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full font-semibold">
            {withdrawals.length} total
          </span>
        )}
      </div>

      {loading ? (
        <div className="p-5 space-y-3">
          {[1, 2].map(i => <div key={i} className="h-16 bg-gray-50 animate-pulse rounded-xl" />)}
        </div>
      ) : withdrawals.length === 0 ? (
        <div className="py-12 text-center">
          <ArrowUpFromLine className="h-8 w-8 mx-auto text-gray-200 mb-2" />
          <p className="text-gray-400 text-sm">Aucun retrait effectué</p>
        </div>
      ) : (
        <>
          <div className="divide-y divide-gray-50">
            {visible.map((w, i) => (
              <motion.div
                key={w.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className="px-5 py-4 hover:bg-gray-50/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0">
                      {w.method === 'MonCash' ? <Phone className="h-4 w-4 text-red-500" /> :
                       w.method === 'NatCash' ? <CreditCard className="h-4 w-4 text-blue-500" /> :
                       <Banknote className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">{w.method}</p>
                      <p className="text-xs text-gray-400">
                        {w.createdAt?.toDate ? format(w.createdAt.toDate(), 'dd MMM yyyy', { locale: fr }) : '—'}
                        {w.accountNumber && ` · ${w.accountNumber}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-black text-gray-900">-${w.amount.toFixed(2)}</span>
                    <StatusBadge status={w.status} map={WITHDRAWAL_STATUS} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
          {withdrawals.length > 4 && (
            <button
              onClick={() => setExpanded(e => !e)}
              className="w-full py-3 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 flex items-center justify-center gap-1 transition-colors border-t border-gray-50"
            >
              {expanded ? <><ChevronUp className="h-3.5 w-3.5" />Voir moins</> : <><ChevronDown className="h-3.5 w-3.5" />Voir {withdrawals.length - 4} de plus</>}
            </button>
          )}
        </>
      )}
    </div>
  );
}

// ─── Referral Card ────────────────────────────────────────────────────────────

function ReferralCard({ affiliate }: { affiliate: Affiliate | null }) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const code = affiliate?.code ?? '—';
  const referralLink = `${window.location.origin}?ref=${code}`;

  const copy = (text: string, setter: (v: boolean) => void) => {
    navigator.clipboard.writeText(text).then(() => {
      setter(true);
      setTimeout(() => setter(false), 2000);
    });
  };

  return (
    <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl p-5 sm:p-6 text-white shadow-xl">
      <h2 className="text-base font-bold mb-1 flex items-center gap-2">
        <Share2 className="h-4 w-4" />
        Parrainage &amp; Partenariat
      </h2>
      <p className="text-white/60 text-xs mb-5">Invitez des clients, gagnez des commissions automatiquement</p>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="bg-white/10 rounded-xl p-3.5 border border-white/20">
          <div className="flex items-center gap-1.5 mb-1 text-white/70">
            <Users className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold">Inscrits</span>
          </div>
          <p className="text-2xl font-black">{affiliate?.referredClients ?? 0}</p>
          <p className="text-white/50 text-[10px] mt-0.5">via votre lien</p>
        </div>
        <div className="bg-white/10 rounded-xl p-3.5 border border-white/20">
          <div className="flex items-center gap-1.5 mb-1 text-white/70">
            <TrendingUp className="h-3.5 w-3.5" />
            <span className="text-xs font-semibold">Ventes</span>
          </div>
          <p className="text-2xl font-black">{affiliate?.monthlySales ?? 0}</p>
          <p className="text-white/50 text-[10px] mt-0.5">ce mois-ci</p>
        </div>
      </div>

      {/* Code affilié */}
      <div className="mb-3">
        <p className="text-white/50 text-xs font-semibold uppercase tracking-wide mb-1.5">Code affilié</p>
        <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-3">
          <Hash className="h-4 w-4 text-white/50 shrink-0" />
          <span className="flex-1 font-mono font-bold text-lg tracking-widest">{code}</span>
          <button
            onClick={() => copy(code, setCopiedCode)}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-semibold transition-colors"
          >
            {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedCode ? 'Copié' : 'Copier'}
          </button>
        </div>
      </div>

      {/* Lien de parrainage */}
      <div>
        <p className="text-white/50 text-xs font-semibold uppercase tracking-wide mb-1.5">Lien de parrainage</p>
        <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-4 py-3">
          <ExternalLink className="h-4 w-4 text-white/50 shrink-0" />
          <span className="flex-1 text-xs text-white/70 truncate">{referralLink}</span>
          <button
            onClick={() => copy(referralLink, setCopiedLink)}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-xs font-semibold transition-colors shrink-0"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedLink ? 'Copié' : 'Copier'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Notification Panel ───────────────────────────────────────────────────────

function NotificationPanel({
  affiliateId,
  notifications,
  loading,
}: {
  affiliateId: string;
  notifications: AffiliateNotification[];
  loading: boolean;
}) {
  const unread = notifications.filter(n => !n.read).length;
  const [open, setOpen] = useState(false);

  const typeIcon: Record<string, React.ReactNode> = {
    bonus:    <Gift className="h-4 w-4 text-violet-500" />,
    referral: <Users className="h-4 w-4 text-blue-500" />,
    purchase: <TrendingUp className="h-4 w-4 text-emerald-500" />,
    revenue:  <TrendingUp className="h-4 w-4 text-emerald-500" />,
    level_up: <Award className="h-4 w-4 text-yellow-500" />,
    prize:    <Star className="h-4 w-4 text-amber-500" />,
    system:   <Bell className="h-4 w-4 text-gray-500" />,
  };

  const handleMarkRead = async (n: AffiliateNotification) => {
    if (!n.read && n.id) {
      await markNotificationAsRead(n.id);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50/50 transition-colors"
      >
        <span className="text-base font-bold text-gray-900 flex items-center gap-2">
          <Bell className="h-4 w-4 text-indigo-500" />
          Notifications
          {unread > 0 && (
            <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 bg-red-500 text-white text-xs font-bold rounded-full">
              {unread}
            </span>
          )}
        </span>
        {open ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="border-t border-gray-50">
              {loading ? (
                <div className="p-5 space-y-3">
                  {[1, 2].map(i => <div key={i} className="h-14 bg-gray-50 animate-pulse rounded-xl" />)}
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-10 text-center">
                  <Bell className="h-8 w-8 mx-auto text-gray-200 mb-2" />
                  <p className="text-gray-400 text-sm">Aucune notification</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                  {notifications.map((n, i) => (
                    <motion.div
                      key={n.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.04 }}
                      onClick={() => handleMarkRead(n)}
                      className={`px-5 py-4 cursor-pointer hover:bg-gray-50/50 transition-colors ${!n.read ? 'bg-indigo-50/30' : ''}`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-xl bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                          {typeIcon[n.type] ?? <Bell className="h-4 w-4 text-gray-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-sm font-semibold ${!n.read ? 'text-gray-900' : 'text-gray-600'}`}>{n.title}</p>
                            {!n.read && <div className="h-2 w-2 rounded-full bg-indigo-500 shrink-0 mt-1.5" />}
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{n.message}</p>
                          {n.createdAt?.toDate && (
                            <p className="text-[10px] text-gray-300 mt-1">
                              {format(n.createdAt.toDate(), 'dd MMM yyyy · HH:mm', { locale: fr })}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Level Progress Bar ───────────────────────────────────────────────────────

function LevelProgress({ affiliate }: { affiliate: Affiliate | null }) {
  if (!affiliate) return null;
  const { level, nextThreshold, progress } = getAffiliateLevelInfo(affiliate.points ?? 0);
  const cfg = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.Bronze;
  const nextLevels: Record<string, string> = { Bronze: 'Silver', Silver: 'Gold', Gold: 'Elite', Elite: 'VIP', VIP: '' };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide font-semibold mb-0.5">Progression de niveau</p>
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.border} ${cfg.color} ${cfg.bg}`}>
            {cfg.icon}{level}
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Points</p>
          <p className="text-xl font-black text-gray-900">{(affiliate.points ?? 0).toLocaleString()}</p>
        </div>
      </div>
      {level !== 'VIP' && (
        <>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-2">
            <motion.div
              className={`h-full rounded-full bg-gradient-to-r ${cfg.gradient}`}
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400">
            <span>{Math.round(progress)}% vers {nextLevels[level]}</span>
            <span>{nextThreshold === Infinity ? '∞' : `${nextThreshold.toLocaleString()} pts`}</span>
          </div>
        </>
      )}
      {level === 'VIP' && (
        <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-semibold">
          <Shield className="h-3.5 w-3.5" />
          Niveau maximum atteint — Félicitations !
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface AffiliateDashboardProProps {
  affiliateId: string;
  onLogout: () => void;
}

type Tab = 'overview' | 'commissions' | 'withdrawals' | 'referral';

export default function AffiliateDashboardPro({ affiliateId, onLogout }: AffiliateDashboardProProps) {
  const { affiliate, loading: affLoading }           = useAffiliateData(affiliateId);
  const { commissions, loading: commLoading }        = useCommissions(affiliateId);
  const { withdrawals, loading: wLoading }           = useAffiliateWithdrawals(affiliateId);
  const { notifications, loading: notifLoading }     = useNotifications(affiliateId);
  const { settings }                                 = useSettings();

  const [activeTab, setActiveTab]   = useState<Tab>('overview');
  const [withdrawOpen, setWithdrawOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.read).length;
  const minWithdrawal = settings?.minWithdrawalUSD ?? 5;

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview',     label: 'Aperçu',       icon: <BarChart3 className="h-4 w-4" /> },
    { key: 'commissions',  label: 'Commissions',  icon: <TrendingUp className="h-4 w-4" /> },
    { key: 'withdrawals',  label: 'Retraits',     icon: <ArrowUpFromLine className="h-4 w-4" /> },
    { key: 'referral',     label: 'Parrainage',   icon: <Share2 className="h-4 w-4" /> },
  ];

  const lvlCfg = LEVEL_CONFIG[affiliate?.level ?? 'Bronze'] ?? LEVEL_CONFIG.Bronze;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Header ── */}
      <header className="bg-white border-b border-gray-100 sticky top-14 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${lvlCfg.gradient} flex items-center justify-center shadow-md`}>
              <User className="h-5 w-5 text-white" />
            </div>
            <div>
              {affLoading ? (
                <div className="h-4 w-28 bg-gray-200 animate-pulse rounded mb-1" />
              ) : (
                <p className="text-sm font-bold text-gray-900 leading-tight">{affiliate?.name ?? '—'}</p>
              )}
              <div className="flex items-center gap-2">
                {affLoading ? (
                  <div className="h-3 w-20 bg-gray-100 animate-pulse rounded" />
                ) : (
                  <>
                    <span className="text-xs text-gray-400 font-mono">#{affiliate?.code}</span>
                    <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold border ${lvlCfg.border} ${lvlCfg.color} ${lvlCfg.bg}`}>
                      {lvlCfg.icon}{affiliate?.level}
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                      <div className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      Actif
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setWithdrawOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors"
            >
              <ArrowUpFromLine className="h-3.5 w-3.5" />
              Retrait
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-2 text-gray-500 hover:bg-gray-100 text-xs font-semibold rounded-lg transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Déconnexion</span>
            </button>
          </div>
        </div>

        {/* Tab nav */}
        <div className="max-w-4xl mx-auto px-4 pb-0">
          <div className="flex gap-0 overflow-x-auto scrollbar-hide">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-all ${
                  activeTab === tab.key
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
              >
                {tab.icon}
                {tab.label}
                {tab.key === 'commissions' && commissions.filter(c => c.status === 'pending').length > 0 && (
                  <span className="h-4 min-w-4 px-1 bg-amber-400 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                    {commissions.filter(c => c.status === 'pending').length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Content ── */}
      <main className="max-w-4xl mx-auto px-4 py-5 pb-20 space-y-4">
        <AnimatePresence mode="wait">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <WalletCard
                affiliate={affiliate}
                onWithdraw={() => setWithdrawOpen(true)}
                loading={affLoading}
              />

              <LevelProgress affiliate={affiliate} />

              {/* Quick stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Commissions validées', value: commissions.filter(c => c.status === 'validated').length, icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />, color: 'text-emerald-700' },
                  { label: 'En attente', value: commissions.filter(c => c.status === 'pending').length, icon: <Clock className="h-4 w-4 text-amber-500" />, color: 'text-amber-700' },
                  { label: 'Retraits', value: withdrawals.length, icon: <ArrowUpFromLine className="h-4 w-4 text-indigo-500" />, color: 'text-indigo-700' },
                  { label: 'Filleuls', value: affiliate?.referredClients ?? 0, icon: <Users className="h-4 w-4 text-blue-500" />, color: 'text-blue-700' },
                ].map(s => (
                  <div key={s.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                    <div className="flex items-center gap-1.5 mb-2">{s.icon}<span className="text-xs text-gray-500 font-medium">{s.label}</span></div>
                    <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Recent commissions preview */}
              {commissions.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-5 py-4 flex items-center justify-between border-b border-gray-50">
                    <h3 className="text-sm font-bold text-gray-900">Commissions récentes</h3>
                    <button
                      onClick={() => setActiveTab('commissions')}
                      className="text-xs text-indigo-600 font-semibold hover:underline flex items-center gap-0.5"
                    >
                      Voir tout <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="divide-y divide-gray-50">
                    {commissions.slice(0, 3).map((c, i) => (
                      <div key={c.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{c.serviceName}</p>
                          <p className="text-xs text-gray-400">
                            {c.createdAt?.toDate ? format(c.createdAt.toDate(), 'dd MMM yyyy', { locale: fr }) : '—'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-emerald-600">+${c.commissionAmountUSD.toFixed(2)}</span>
                          <StatusBadge status={c.status} map={COMMISSION_STATUS} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <NotificationPanel
                affiliateId={affiliateId}
                notifications={notifications}
                loading={notifLoading}
              />
            </motion.div>
          )}

          {/* COMMISSIONS TAB */}
          {activeTab === 'commissions' && (
            <motion.div
              key="commissions"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <CommissionTable commissions={commissions} loading={commLoading} />
            </motion.div>
          )}

          {/* WITHDRAWALS TAB */}
          {activeTab === 'withdrawals' && (
            <motion.div
              key="withdrawals"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              {/* Wallet summary */}
              <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-5 text-white">
                <p className="text-white/60 text-xs font-semibold uppercase tracking-widest mb-2">Solde disponible</p>
                <p className="text-3xl font-black mb-4">
                  ${(affiliate?.commissionBalance ?? affiliate?.balance ?? 0).toFixed(2)}
                </p>
                <button
                  onClick={() => setWithdrawOpen(true)}
                  className="flex items-center gap-2 px-5 py-3 bg-white text-gray-900 font-bold text-sm rounded-xl hover:bg-white/90 active:scale-[0.98] transition-all"
                >
                  <ArrowUpFromLine className="h-4 w-4" />
                  Demander un retrait
                </button>
              </div>

              <WithdrawalHistory withdrawals={withdrawals} loading={wLoading} />
            </motion.div>
          )}

          {/* REFERRAL TAB */}
          {activeTab === 'referral' && (
            <motion.div
              key="referral"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <ReferralCard affiliate={affiliate} />

              {/* Commission tiers info */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Gift className="h-4 w-4 text-indigo-500" />
                  Structure des commissions
                </h3>
                <div className="space-y-3">
                  {[
                    { type: 'Vente directe (niveau 1)', commission: '75 HTG / vente', color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
                    { type: 'Parrainage niveau 2',      commission: '15 HTG / vente', color: 'bg-blue-50 border-blue-200 text-blue-700' },
                    { type: 'Parrainage niveau 3',      commission: '10 HTG / vente', color: 'bg-violet-50 border-violet-200 text-violet-700' },
                  ].map(row => (
                    <div key={row.type} className={`flex items-center justify-between px-4 py-3 rounded-xl border text-sm ${row.color}`}>
                      <span className="font-medium">{row.type}</span>
                      <span className="font-black">{row.commission}</span>
                    </div>
                  ))}
                </div>
              </div>

              <NotificationPanel
                affiliateId={affiliateId}
                notifications={notifications}
                loading={notifLoading}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Withdrawal Modal ── */}
      <WithdrawalModal
        open={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        affiliate={affiliate}
        minWithdrawal={minWithdrawal}
      />

      {/* ── Mobile FAB ── */}
      <div className="sm:hidden fixed bottom-6 right-4 z-20">
        <button
          onClick={() => setWithdrawOpen(true)}
          className="flex items-center gap-2 px-4 py-3 bg-indigo-600 text-white font-bold text-sm rounded-full shadow-lg shadow-indigo-300 hover:bg-indigo-700 active:scale-95 transition-all"
        >
          <ArrowUpFromLine className="h-4 w-4" />
          Retrait
        </button>
      </div>
    </div>
  );
}
