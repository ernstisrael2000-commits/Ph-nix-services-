import React, { useState, useCallback } from 'react';
import {
  useAllAffiliates, useAllWithdrawals, useAllAffiliateRequests,
  saveAffiliate, deleteAffiliate, updateWithdrawalStatus,
  updateAffiliateRequestStatus, getAffiliateLevelInfo,
} from '../services/affiliateService';
import { Affiliate, WithdrawalRequest, AffiliateRequest, AffiliateLevel } from '../types';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import {
  Users, Search, Plus, Edit2, Trash2, CheckCircle2, XCircle, Clock,
  Loader2, Award, Star, Shield, Zap, Phone, CreditCard, Banknote,
  ChevronDown, ChevronUp, X, Save, Eye, EyeOff, RefreshCw,
  TrendingUp, DollarSign, AlertCircle, ArrowUpFromLine, BadgeCheck,
  Filter, MoreVertical,
} from 'lucide-react';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(ts: any) {
  if (!ts) return '—';
  const d = ts?.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return format(d, 'dd MMM yyyy HH:mm', { locale: fr });
}

const LEVEL_CFG: Record<string, { color: string; bg: string; border: string; gradient: string; icon: React.ReactNode }> = {
  Bronze: { color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-300', gradient: 'from-amber-500 to-orange-500', icon: <Award className="h-3 w-3" /> },
  Silver: { color: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-300', gradient: 'from-slate-400 to-slate-500', icon: <Award className="h-3 w-3" /> },
  Gold:   { color: 'text-yellow-700', bg: 'bg-yellow-50', border: 'border-yellow-400', gradient: 'from-yellow-400 to-amber-500', icon: <Star className="h-3 w-3" /> },
  Elite:  { color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-400', gradient: 'from-violet-500 to-purple-600', icon: <Zap className="h-3 w-3" /> },
  VIP:    { color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-400', gradient: 'from-emerald-500 to-teal-600', icon: <Shield className="h-3 w-3" /> },
};

function LevelBadge({ level }: { level: string }) {
  const cfg = LEVEL_CFG[level] ?? LEVEL_CFG.Bronze;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${cfg.bg} ${cfg.border} ${cfg.color}`}>
      {cfg.icon}{level}
    </span>
  );
}

const WITHDRAWAL_STATUS_CFG: Record<string, { label: string; color: string; bg: string; border: string; icon: React.ReactNode }> = {
  pending:  { label: 'En attente', color: 'text-amber-700',   bg: 'bg-amber-50',   border: 'border-amber-200',   icon: <Clock className="h-3 w-3" /> },
  approved: { label: 'Approuvé',   color: 'text-blue-700',    bg: 'bg-blue-50',    border: 'border-blue-200',    icon: <CheckCircle2 className="h-3 w-3" /> },
  paid:     { label: 'Payé',       color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', icon: <BadgeCheck className="h-3 w-3" /> },
  rejected: { label: 'Refusé',     color: 'text-red-600',     bg: 'bg-red-50',     border: 'border-red-200',     icon: <XCircle className="h-3 w-3" /> },
};

const REQUEST_STATUS_CFG: Record<string, { label: string; color: string; bg: string }> = {
  pending:  { label: 'En attente', color: 'text-amber-700',   bg: 'bg-amber-50' },
  approved: { label: 'Approuvée',  color: 'text-emerald-700', bg: 'bg-emerald-50' },
  rejected: { label: 'Refusée',    color: 'text-red-600',     bg: 'bg-red-50' },
};

// ─── Affiliate Edit Modal ─────────────────────────────────────────────────────

function AffiliateEditModal({
  affiliate,
  onClose,
  onSaved,
}: { affiliate: Affiliate | null; onClose: () => void; onSaved: () => void }) {
  const isNew = !affiliate?.id;

  // Creation: only the essentials
  const [name, setName] = useState(affiliate?.name ?? '');
  const [email, setEmail] = useState(affiliate?.email ?? '');
  const [phone, setPhone] = useState(affiliate?.info?.phone ?? '');
  const [password, setPassword] = useState('');
  const [level, setLevel] = useState<AffiliateLevel>(affiliate?.level ?? 'Bronze');
  const [commissionBalance, setCommissionBalance] = useState(affiliate?.commissionBalance ?? 0);
  const [parentAffiliateId, setParentAffiliateId] = useState(affiliate?.parentAffiliateId ?? '');
  const [saving, setSaving] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Le nom complet est obligatoire'); return; }
    if (isNew && !email.trim()) { toast.error("L'email est obligatoire"); return; }

    setSaving(true);
    try {
      if (isNew) {
        // Auto-generate everything the system needs
        const base = name.toLowerCase().replace(/\s+/g, '');
        const username = base + Math.floor(1000 + Math.random() * 9000);
        const code = 'AFF' + Math.floor(100000 + Math.random() * 900000);
        const walletId = Math.floor(10000000 + Math.random() * 90000000).toString();
        const pwd = password.trim() || Math.random().toString(36).slice(-8);

        await saveAffiliate({
          name: name.trim(),
          email: email.trim(),
          username,
          password: pwd,
          code,
          walletId,
          level: 'Bronze',
          balance: 0,
          commissionBalance: 0,
          totalEarnings: 0,
          totalWithdrawn: 0,
          referredClients: 0,
          monthlyReferredClients: 0,
          monthlySales: 0,
          points: 0,
          directRevenue: 0,
          indirectRevenue: 0,
          ...(phone.trim() && { info: { phone: phone.trim(), email: email.trim() } }),
          ...(parentAffiliateId.trim() && { parentAffiliateId: parentAffiliateId.trim() }),
        });
      } else {
        // Edit: only update what the admin explicitly touched
        const updates: Partial<Affiliate> = {
          name: name.trim(),
          email: email.trim(),
          level,
          commissionBalance,
          info: { ...(affiliate?.info ?? {}), phone: phone.trim(), email: email.trim() },
          ...(parentAffiliateId.trim() ? { parentAffiliateId: parentAffiliateId.trim() } : {}),
          ...(password.trim() ? { password: password.trim() } : {}),
        };
        await saveAffiliate(updates, affiliate!.id);
      }

      toast.success(isNew ? 'Affilié créé avec succès !' : 'Affilié mis à jour !');
      onSaved();
      onClose();
    } catch { toast.error('Erreur lors de la sauvegarde.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <motion.div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-bold text-gray-900">
              {isNew ? 'Ajouter un affilié' : "Modifier l'affilié"}
            </h3>
            {isNew && (
              <p className="text-xs text-gray-400 mt-0.5">Le code, l'identifiant et le portefeuille sont générés automatiquement.</p>
            )}
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Nom complet <span className="text-red-400">*</span></label>
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Jean Dupont"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Email {isNew && <span className="text-red-400">*</span>}
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="jean@example.com"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Numéro de téléphone</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+509 XXXX XXXX"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              {isNew ? 'Mot de passe' : 'Nouveau mot de passe (laisser vide pour ne pas changer)'}
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder={isNew ? 'Laissez vide pour générer automatiquement' : '••••••••'}
                className="w-full px-3 py-2.5 pr-10 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
              <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Edit-only fields */}
          {!isNew && (
            <>
              <div className="grid grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Niveau</label>
                  <select
                    value={level}
                    onChange={e => setLevel(e.target.value as AffiliateLevel)}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  >
                    {['Bronze', 'Silver', 'Gold', 'Elite', 'VIP'].map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Solde commissions ($)</label>
                  <input
                    type="number"
                    value={commissionBalance}
                    onChange={e => setCommissionBalance(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Code de l'affilié parrain (optionnel)</label>
                <input
                  value={parentAffiliateId}
                  onChange={e => setParentAffiliateId(e.target.value)}
                  placeholder="ID du parrain dans Firestore"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-colors">
            Annuler
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Sauvegarde…' : isNew ? 'Créer l\'affilié' : 'Sauvegarder'}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// ─── Affiliates List ──────────────────────────────────────────────────────────

function AffiliatesList() {
  const { affiliates, loading } = useAllAffiliates();
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('all');
  const [editing, setEditing] = useState<Affiliate | null | 'new'>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const filtered = affiliates.filter(a => {
    const matchSearch = !search || a.name?.toLowerCase().includes(search.toLowerCase()) ||
      a.username?.toLowerCase().includes(search.toLowerCase()) ||
      a.code?.toLowerCase().includes(search.toLowerCase());
    const matchLevel = levelFilter === 'all' || a.level === levelFilter;
    return matchSearch && matchLevel;
  });

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await deleteAffiliate(id);
      toast.success('Affilié supprimé');
      setConfirmDelete(null);
    } catch { toast.error('Erreur lors de la suppression'); }
    finally { setDeleting(false); }
  };

  // Summary stats
  const totalBalance  = affiliates.reduce((s, a) => s + (a.balance ?? 0), 0);
  const totalEarnings = affiliates.reduce((s, a) => s + (a.totalEarnings ?? 0), 0);
  const totalReferrals = affiliates.reduce((s, a) => s + (a.referredClients ?? 0), 0);

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total affiliés', value: affiliates.length, icon: <Users className="h-4 w-4 text-indigo-500" /> },
          { label: 'Solde total ($)', value: `$${totalBalance.toFixed(2)}`, icon: <DollarSign className="h-4 w-4 text-emerald-500" /> },
          { label: 'Total gagné ($)', value: `$${totalEarnings.toFixed(2)}`, icon: <TrendingUp className="h-4 w-4 text-blue-500" /> },
          { label: 'Total filleuls', value: totalReferrals, icon: <Users className="h-4 w-4 text-violet-500" /> },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <div className="flex items-center gap-1.5 mb-1.5">{s.icon}<span className="text-xs text-gray-500">{s.label}</span></div>
            <p className="text-xl font-black text-gray-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl border border-gray-100 shadow-sm p-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-300" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher par nom, identifiant, code…"
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
          />
        </div>
        <select
          value={levelFilter}
          onChange={e => setLevelFilter(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
        >
          <option value="all">Tous les niveaux</option>
          {['Bronze','Silver','Gold','Elite','VIP'].map(l => <option key={l}>{l}</option>)}
        </select>
        <button
          onClick={() => setEditing('new')}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />Ajouter
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin text-indigo-400 mx-auto" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="h-10 w-10 mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400">Aucun affilié trouvé</p>
          </div>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">Affilié</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wide">Niveau</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wide">Solde</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wide">Total gagné</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wide">Filleuls</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wide">Points</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((a, i) => (
                    <motion.tr key={a.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-3.5">
                        <div>
                          <p className="font-semibold text-gray-800">{a.name}</p>
                          <p className="text-xs text-gray-400 font-mono">{a.code} · @{a.username}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3.5"><LevelBadge level={a.level} /></td>
                      <td className="px-4 py-3.5 text-right font-bold text-gray-900">${(a.commissionBalance ?? a.balance ?? 0).toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-right text-emerald-600 font-semibold">${(a.totalEarnings ?? 0).toFixed(2)}</td>
                      <td className="px-4 py-3.5 text-center text-gray-600">{a.referredClients ?? 0}</td>
                      <td className="px-4 py-3.5 text-center text-gray-600">{(a.points ?? 0).toLocaleString()}</td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => setEditing(a)} className="p-1.5 hover:bg-indigo-50 text-indigo-500 rounded-lg transition-colors" title="Modifier">
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button onClick={() => setConfirmDelete(a.id!)} className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg transition-colors" title="Supprimer">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden divide-y divide-gray-50">
              {filtered.map(a => (
                <div key={a.id} className="px-4 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-900">{a.name}</p>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">{a.code}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <LevelBadge level={a.level} />
                        <span className="text-xs text-gray-500">{a.referredClients ?? 0} filleuls</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p className="font-bold text-gray-900">${(a.commissionBalance ?? a.balance ?? 0).toFixed(2)}</p>
                      <div className="flex gap-1">
                        <button onClick={() => setEditing(a)} className="p-1.5 hover:bg-indigo-50 text-indigo-500 rounded-lg"><Edit2 className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setConfirmDelete(a.id!)} className="p-1.5 hover:bg-red-50 text-red-400 rounded-lg"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Edit modal */}
      <AnimatePresence>
        {editing !== null && (
          <AffiliateEditModal
            affiliate={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={() => setRefresh(r => r + 1)}
          />
        )}
      </AnimatePresence>

      {/* Delete confirm */}
      <AnimatePresence>
        {confirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setConfirmDelete(null)}>
            <motion.div
              className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm"
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
            >
              <div className="h-12 w-12 rounded-xl bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="h-6 w-6 text-red-500" />
              </div>
              <h3 className="text-center font-bold text-gray-900 mb-2">Supprimer l'affilié ?</h3>
              <p className="text-center text-sm text-gray-400 mb-6">Cette action est irréversible. Toutes les données de cet affilié seront supprimées.</p>
              <div className="flex gap-3">
                <button onClick={() => setConfirmDelete(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 text-sm font-semibold hover:bg-gray-50">Annuler</button>
                <button
                  onClick={() => handleDelete(confirmDelete)}
                  disabled={deleting}
                  className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  Supprimer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Withdrawal Requests ──────────────────────────────────────────────────────

function WithdrawalRequests() {
  const { withdrawals, loading } = useAllWithdrawals();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'paid' | 'rejected'>('pending');
  const [processing, setProcessing] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const filtered = filter === 'all' ? withdrawals : withdrawals.filter(w => w.status === filter);
  const pendingCount = withdrawals.filter(w => w.status === 'pending').length;

  const handleApprove = async (id: string) => {
    setProcessing(id);
    try {
      await updateWithdrawalStatus(id, 'approved');
      toast.success('Retrait approuvé');
    } catch (e: any) { toast.error(e.message || 'Erreur lors de l\'approbation'); }
    finally { setProcessing(null); }
  };

  const handleReject = async () => {
    if (!rejectId) return;
    setProcessing(rejectId);
    try {
      await updateWithdrawalStatus(rejectId, 'rejected', rejectReason);
      toast.success('Retrait refusé');
      setRejectId(null);
      setRejectReason('');
    } catch (e: any) { toast.error(e.message || 'Erreur lors du refus'); }
    finally { setProcessing(null); }
  };

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'En attente', value: withdrawals.filter(w => w.status === 'pending').length, color: 'text-amber-600' },
          { label: 'Approuvés', value: withdrawals.filter(w => w.status === 'approved').length, color: 'text-blue-600' },
          { label: 'Payés', value: withdrawals.filter(w => w.status === 'paid').length, color: 'text-emerald-600' },
          { label: 'Total $', value: `$${withdrawals.filter(w => w.status === 'pending').reduce((s, w) => s + w.amount, 0).toFixed(2)}`, color: 'text-gray-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <p className="text-xs text-gray-400 mb-1">{s.label}</p>
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3">
        <div className="flex gap-1 flex-wrap">
          {([
            { key: 'pending',  label: `En attente${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
            { key: 'approved', label: 'Approuvés' },
            { key: 'paid',     label: 'Payés' },
            { key: 'rejected', label: 'Refusés' },
            { key: 'all',      label: 'Tout' },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === f.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-500 hover:bg-gray-100'
              } ${f.key === 'pending' && pendingCount > 0 && filter !== 'pending' ? 'ring-2 ring-amber-300 ring-offset-1' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin text-indigo-400 mx-auto" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <ArrowUpFromLine className="h-10 w-10 mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 text-sm">Aucun retrait {filter !== 'all' ? `"${filter}"` : ''}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map((w, i) => {
              const sCfg = WITHDRAWAL_STATUS_CFG[w.status] ?? WITHDRAWAL_STATUS_CFG.pending;
              const isPending = w.status === 'pending';
              const isProcessing = processing === w.id;
              return (
                <motion.div key={w.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                  className={`px-5 py-4 ${isPending ? 'bg-amber-50/30' : ''}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className="font-semibold text-gray-900">{w.affiliateName}</p>
                        <span className="text-xs text-gray-400 font-mono">{w.affiliateCode}</span>
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${sCfg.bg} ${sCfg.border} ${sCfg.color}`}>
                          {sCfg.icon}{sCfg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          {w.method === 'MonCash' ? <Phone className="h-3 w-3 text-red-400" /> :
                           w.method === 'NatCash' ? <CreditCard className="h-3 w-3 text-blue-400" /> :
                           <Banknote className="h-3 w-3 text-emerald-400" />}
                          {w.method}
                        </span>
                        <span>{w.accountNumber}</span>
                        <span>{fmt(w.createdAt)}</span>
                      </div>
                      {(w as any).rejectionReason && (
                        <p className="text-xs text-red-500 mt-1">Motif : {(w as any).rejectionReason}</p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <p className="text-lg font-black text-gray-900">${w.amount.toFixed(2)}</p>
                      {isPending && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(w.id!)}
                            disabled={isProcessing}
                            className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500 text-white text-xs font-bold rounded-lg hover:bg-emerald-600 disabled:opacity-50 transition-colors"
                          >
                            {isProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                            Approuver
                          </button>
                          <button
                            onClick={() => setRejectId(w.id!)}
                            disabled={isProcessing}
                            className="flex items-center gap-1 px-3 py-1.5 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors"
                          >
                            <XCircle className="h-3 w-3" />
                            Refuser
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reject modal */}
      <AnimatePresence>
        {rejectId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setRejectId(null)}>
            <motion.div
              className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm"
              initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
              onClick={e => e.stopPropagation()}
            >
              <h3 className="font-bold text-gray-900 mb-2">Refuser le retrait</h3>
              <p className="text-sm text-gray-500 mb-4">Vous pouvez indiquer un motif de refus (optionnel).</p>
              <textarea
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                placeholder="Motif du refus (ex: informations incorrectes)…"
                rows={3}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-300 resize-none mb-4"
              />
              <div className="flex gap-3">
                <button onClick={() => setRejectId(null)} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 text-sm font-semibold hover:bg-gray-50">Annuler</button>
                <button
                  onClick={handleReject}
                  disabled={!!processing}
                  className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
                  Refuser
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Registration Requests ────────────────────────────────────────────────────

function RegistrationRequests() {
  const { requests, loading } = useAllAffiliateRequests();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [processing, setProcessing] = useState<string | null>(null);

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  const handleStatus = async (id: string, status: 'approved' | 'rejected') => {
    setProcessing(id);
    try {
      await updateAffiliateRequestStatus(id, status);
      toast.success(status === 'approved'
        ? 'Demande approuvée — compte créé automatiquement !'
        : 'Demande refusée');
    } catch { toast.error('Erreur lors du traitement'); }
    finally { setProcessing(null); }
  };

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'En attente', value: pendingCount, color: 'text-amber-600' },
          { label: 'Approuvées', value: requests.filter(r => r.status === 'approved').length, color: 'text-emerald-600' },
          { label: 'Total', value: requests.length, color: 'text-gray-700' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm text-center">
            <p className="text-xs text-gray-400 mb-1">{s.label}</p>
            <p className={`text-xl font-black ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-3">
        <div className="flex gap-1">
          {([
            { key: 'pending',  label: `En attente${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
            { key: 'approved', label: 'Approuvées' },
            { key: 'rejected', label: 'Refusées' },
            { key: 'all',      label: 'Tout' },
          ] as const).map(f => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                filter === f.key ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-100'
              } ${f.key === 'pending' && pendingCount > 0 && filter !== 'pending' ? 'ring-2 ring-amber-300 ring-offset-1' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin text-indigo-400 mx-auto" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="h-10 w-10 mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 text-sm">Aucune demande</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {filtered.map((r, i) => {
              const sCfg = REQUEST_STATUS_CFG[r.status] ?? REQUEST_STATUS_CFG.pending;
              const isPending = r.status === 'pending';
              const isProcessing = processing === r.id;
              return (
                <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                  className={`px-5 py-4 ${isPending ? 'bg-amber-50/30' : ''}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-900">{r.name}</p>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${sCfg.bg} ${sCfg.color}`}>{sCfg.label}</span>
                      </div>
                      <div className="flex items-center gap-3 flex-wrap text-xs text-gray-500">
                        <span>{r.email}</span>
                        <span>{r.phone}</span>
                        <span>{fmt(r.createdAt)}</span>
                      </div>
                      {r.message && (
                        <p className="text-xs text-gray-400 mt-1.5 bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                          "{r.message}"
                        </p>
                      )}
                      {(r as any).referralCode && (
                        <p className="text-xs text-indigo-600 mt-1">Code parrain : {(r as any).referralCode}</p>
                      )}
                    </div>
                    {isPending && (
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => handleStatus(r.id!, 'approved')}
                          disabled={isProcessing}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500 text-white text-xs font-bold rounded-lg hover:bg-emerald-600 disabled:opacity-50 transition-colors"
                        >
                          {isProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                          Approuver
                        </button>
                        <button
                          onClick={() => handleStatus(r.id!, 'rejected')}
                          disabled={isProcessing}
                          className="flex items-center gap-1 px-3 py-1.5 bg-red-50 border border-red-200 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 disabled:opacity-50 transition-colors"
                        >
                          <XCircle className="h-3 w-3" />
                          Refuser
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Section ─────────────────────────────────────────────────────────────

type AffTab = 'affiliates' | 'withdrawals' | 'requests';

export default function AdminAffiliatesSection() {
  const [tab, setTab] = useState<AffTab>('affiliates');
  const { requests } = useAllAffiliateRequests();
  const { withdrawals } = useAllWithdrawals();

  const pendingRequests    = requests.filter(r => r.status === 'pending').length;
  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending').length;

  const tabs: { key: AffTab; label: string; badge?: number }[] = [
    { key: 'affiliates',  label: 'Affiliés' },
    { key: 'withdrawals', label: 'Retraits',  badge: pendingWithdrawals },
    { key: 'requests',    label: 'Demandes',  badge: pendingRequests },
  ];

  return (
    <div className="space-y-4">
      {/* Tab bar */}
      <div className="flex gap-1 bg-white rounded-xl border border-gray-100 shadow-sm p-1.5">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-sm font-semibold rounded-lg transition-all ${
              tab === t.key ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            {t.label}
            {t.badge && t.badge > 0 ? (
              <span className={`h-5 min-w-5 px-1 rounded-full text-[10px] font-black flex items-center justify-center ${tab === t.key ? 'bg-white/25 text-white' : 'bg-amber-400 text-white'}`}>
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === 'affiliates' && (
          <motion.div key="affiliates" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <AffiliatesList />
          </motion.div>
        )}
        {tab === 'withdrawals' && (
          <motion.div key="withdrawals" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <WithdrawalRequests />
          </motion.div>
        )}
        {tab === 'requests' && (
          <motion.div key="requests" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
            <RegistrationRequests />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
