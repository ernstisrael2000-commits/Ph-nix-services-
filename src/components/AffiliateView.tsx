import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users, TrendingUp, Shield, Award, ChevronRight, Zap, Star,
  DollarSign, Gift, Network, ArrowRight, Lock, UserPlus,
  Loader2, CheckCircle2, ExternalLink, Eye, EyeOff,
} from 'lucide-react';
import { Affiliate, AffiliateRequest } from '../types';
import { loginAffiliate, submitAffiliateRequest } from '../services/affiliateService';
import { loginWithGoogle } from '../services/authService';
import { isInIframe } from '../lib/google-auth';
import { toast } from 'sonner';
import AffiliateDashboardPro from './AffiliateDashboardPro';

// ─── Google icon ─────────────────────────────────────────────────────────────

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

// ─── Affiliate Login Form ─────────────────────────────────────────────────────

function AffiliateLoginForm({ onLogin }: { onLogin: (a: Affiliate) => void }) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Register form
  const [regData, setRegData] = useState({ name: '', email: '', phone: '', referralCode: '', message: '' });
  const [regLoading, setRegLoading] = useState(false);
  const [regDone, setRegDone] = useState(false);
  const [googleRegistration, setGoogleRegistration] = useState<{ uid: string; email: string; name: string } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) { toast.error('Remplissez tous les champs'); return; }
    setLoading(true);
    try {
      const affiliate = await loginAffiliate(username.trim(), password.trim());
      if (affiliate) {
        toast.success(`Bienvenue, ${affiliate.name} !`);
        onLogin(affiliate);
      } else {
        toast.error('Identifiants incorrects.');
      }
    } catch { toast.error('Erreur lors de la connexion.'); }
    finally { setLoading(false); }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await loginWithGoogle('affiliate');
      if (result.noAccount) {
        setGoogleRegistration({ uid: result.googleUid!, email: result.googleEmail!, name: result.googleName || '' });
        setRegData(d => ({ ...d, name: result.googleName || '', email: result.googleEmail || '' }));
        setTab('register');
        toast.info("Aucun compte trouvé. Complétez votre inscription.");
      } else if (result.error) {
        toast.error(result.error);
      } else if (result.affiliate) {
        toast.success(`Bienvenue, ${result.affiliate.name} !`);
        onLogin(result.affiliate);
      }
    } catch (e: any) { toast.error(e?.message || "Erreur connexion Google."); }
    finally { setLoading(false); }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regData.name || !regData.phone) { toast.error('Nom et téléphone sont obligatoires'); return; }
    if (!googleRegistration && !regData.email) { toast.error('Email requis'); return; }
    setRegLoading(true);
    try {
      const payload: Partial<AffiliateRequest> = {
        ...regData,
        email: googleRegistration ? googleRegistration.email : regData.email,
        ...(googleRegistration && { uid: googleRegistration.uid }),
      };
      await submitAffiliateRequest(payload);
      try {
        await fetch('/api/notify-registration', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...payload, date: new Date().toLocaleString('fr-FR') }),
        });
      } catch {}
      setRegDone(true);
    } catch { toast.error("Erreur lors de l'envoi."); }
    finally { setRegLoading(false); }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Tab switcher */}
      <div className="flex bg-white/10 backdrop-blur-sm rounded-2xl p-1 mb-6">
        {[
          { key: 'login', label: 'Se connecter' },
          { key: 'register', label: 'S\'inscrire' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all ${
              tab === t.key ? 'bg-white text-indigo-700 shadow-md' : 'text-white/70 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {/* ── LOGIN ── */}
        {tab === 'login' && (
          <motion.div key="login" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-white/80 mb-1.5">Nom d'utilisateur</label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="votre_identifiant"
                  className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-white/80 mb-1.5">Mot de passe</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 pr-12 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
                  />
                  <button type="button" onClick={() => setShowPassword(s => !s)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/50 hover:text-white">
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-white text-indigo-700 font-bold rounded-xl hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                {loading ? 'Connexion…' : 'Se connecter'}
              </button>
            </form>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-white/20" />
              <span className="text-white/40 text-xs">ou</span>
              <div className="flex-1 h-px bg-white/20" />
            </div>

            <button
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3 bg-white/10 border border-white/20 text-white font-semibold rounded-xl hover:bg-white/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
            >
              <GoogleIcon />
              Continuer avec Google
            </button>
            {isInIframe() && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-400/20 border border-amber-400/30 mt-3">
                <ExternalLink className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200 leading-relaxed">
                  Google indisponible dans l'aperçu.{' '}
                  <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="underline font-bold">Ouvrir en plein écran</a>.
                </p>
              </div>
            )}
            <p className="mt-5 text-center text-xs text-white/40">
              Identifiants fournis par l'administrateur après approbation.
            </p>
          </motion.div>
        )}

        {/* ── REGISTER ── */}
        {tab === 'register' && (
          <motion.div key="register" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }}>
            {regDone ? (
              <div className="text-center py-6">
                <div className="h-16 w-16 rounded-full bg-emerald-400/20 border border-emerald-400/30 flex items-center justify-center mx-auto mb-4">
                  <CheckCircle2 className="h-8 w-8 text-emerald-300" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Demande envoyée !</h3>
                <p className="text-white/60 text-sm leading-relaxed">
                  Votre demande a été transmise à l'administrateur Phénix. Vous serez contacté après approbation pour recevoir vos identifiants.
                </p>
                <button
                  onClick={() => { setRegDone(false); setTab('login'); }}
                  className="mt-6 px-5 py-2.5 bg-white/10 border border-white/20 text-white text-sm font-semibold rounded-xl hover:bg-white/20 transition-all"
                >
                  Retour à la connexion
                </button>
              </div>
            ) : (
              <form onSubmit={handleRegister} className="space-y-4">
                {googleRegistration && (
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-blue-400/20 border border-blue-400/30">
                    <GoogleIcon />
                    <div>
                      <p className="text-xs font-bold text-blue-200">Inscription via Google</p>
                      <p className="text-[11px] text-blue-300">{googleRegistration.email}</p>
                    </div>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold text-white/80 mb-1.5">Nom complet *</label>
                  <input
                    type="text"
                    value={regData.name}
                    onChange={e => setRegData(d => ({ ...d, name: e.target.value }))}
                    placeholder="Jean Dupont"
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
                    required
                  />
                </div>
                {!googleRegistration && (
                  <div>
                    <label className="block text-sm font-semibold text-white/80 mb-1.5">Email *</label>
                    <input
                      type="email"
                      value={regData.email}
                      onChange={e => setRegData(d => ({ ...d, email: e.target.value }))}
                      placeholder="jean@example.com"
                      className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
                      required
                    />
                  </div>
                )}
                <div>
                  <label className="block text-sm font-semibold text-white/80 mb-1.5">Téléphone *</label>
                  <input
                    type="tel"
                    value={regData.phone}
                    onChange={e => setRegData(d => ({ ...d, phone: e.target.value }))}
                    placeholder="+509 xxxx xxxx"
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-white/80 mb-1.5">Code de parrainage (optionnel)</label>
                  <input
                    type="text"
                    value={regData.referralCode}
                    onChange={e => setRegData(d => ({ ...d, referralCode: e.target.value }))}
                    placeholder="AFFxxxxxx"
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-white/80 mb-1.5">Motivation (optionnel)</label>
                  <textarea
                    value={regData.message}
                    onChange={e => setRegData(d => ({ ...d, message: e.target.value }))}
                    placeholder="Parlez-nous de votre audience ou de votre motivation..."
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/40 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full py-3.5 bg-white text-indigo-700 font-bold rounded-xl hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50 shadow-lg flex items-center justify-center gap-2"
                >
                  {regLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                  {regLoading ? 'Envoi…' : 'Envoyer ma demande'}
                </button>
              </form>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Landing Page (not logged in) ────────────────────────────────────────────

const BENEFITS = [
  { icon: <DollarSign className="h-5 w-5" />, title: 'Commissions automatiques', desc: 'Gagnez à chaque vente générée via votre lien', color: 'from-emerald-500 to-teal-600' },
  { icon: <Network className="h-5 w-5" />, title: 'Réseau multi-niveaux', desc: 'Commissions sur 3 niveaux de parrainage', color: 'from-blue-500 to-indigo-600' },
  { icon: <Gift className="h-5 w-5" />, title: 'Bonus & récompenses', desc: 'Montez en niveau et gagnez des primes mensuelles', color: 'from-violet-500 to-purple-700' },
  { icon: <Zap className="h-5 w-5" />, title: 'Retraits rapides', desc: 'MonCash, NatCash ou virement bancaire', color: 'from-amber-500 to-orange-600' },
];

const LEVELS = [
  { name: 'Bronze', color: 'from-amber-500 to-orange-600', icon: <Award className="h-4 w-4" />, desc: '0–249 pts' },
  { name: 'Silver', color: 'from-slate-400 to-slate-600', icon: <Award className="h-4 w-4" />, desc: '250–999 pts' },
  { name: 'Gold',   color: 'from-yellow-400 to-amber-500', icon: <Star className="h-4 w-4" />,  desc: '1000–2499 pts' },
  { name: 'Elite',  color: 'from-violet-500 to-purple-700', icon: <Zap className="h-4 w-4" />, desc: '2500–4999 pts' },
  { name: 'VIP',    color: 'from-emerald-500 to-teal-600', icon: <Shield className="h-4 w-4" />, desc: '5000+ pts' },
];

function AffiliateLandingPage({ onLogin }: { onLogin: (a: Affiliate) => void }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-indigo-800 to-violet-900">
      {/* Hero */}
      <div className="relative overflow-hidden">
        {/* Background decorations */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-violet-500/20 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-indigo-400/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-6xl mx-auto px-4 pt-12 pb-8 sm:pt-20 sm:pb-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: hero text */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/10 border border-white/20 rounded-full text-xs text-white/70 font-semibold mb-6">
                <Users className="h-3.5 w-3.5 text-indigo-300" />
                Programme d'affiliation Phénix Services
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-4">
                Gagnez de l'argent en
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 to-violet-300"> recommandant</span>
                <br />nos services
              </h1>
              <p className="text-white/60 text-lg leading-relaxed mb-8">
                Rejoignez notre réseau d'affiliés et gagnez des commissions automatiques sur chaque vente. 
                Accès à un tableau de bord complet pour suivre vos gains.
              </p>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { value: '75 HTG', label: 'Commission directe' },
                  { value: '3 niveaux', label: 'Parrainage' },
                  { value: '5 paliers', label: 'Bronze → VIP' },
                ].map(s => (
                  <div key={s.label} className="text-center">
                    <p className="text-xl font-black text-white">{s.value}</p>
                    <p className="text-xs text-white/50">{s.label}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Right: login form */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
              <AffiliateLoginForm onLogin={onLogin} />
            </motion.div>
          </div>
        </div>
      </div>

      {/* Benefits */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Pourquoi rejoindre Phénix Affiliés ?</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BENEFITS.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:bg-white/10 transition-colors"
            >
              <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${b.color} flex items-center justify-center text-white mb-4`}>
                {b.icon}
              </div>
              <h3 className="text-white font-bold mb-1">{b.title}</h3>
              <p className="text-white/50 text-sm leading-relaxed">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Levels */}
      <div className="max-w-6xl mx-auto px-4 pb-20">
        <h2 className="text-2xl font-bold text-white text-center mb-8">Système de niveaux</h2>
        <div className="flex flex-wrap justify-center gap-3">
          {LEVELS.map((lvl, i) => (
            <motion.div
              key={lvl.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 rounded-full"
            >
              <div className={`h-6 w-6 rounded-full bg-gradient-to-br ${lvl.color} flex items-center justify-center text-white`}>
                {lvl.icon}
              </div>
              <span className="text-white font-bold text-sm">{lvl.name}</span>
              <span className="text-white/40 text-xs">{lvl.desc}</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main AffiliateView ───────────────────────────────────────────────────────

interface AffiliateViewProps {
  loggedAffiliate: Affiliate | null;
  onLogin: (affiliate: Affiliate) => void;
  onLogout: () => void;
}

export default function AffiliateView({ loggedAffiliate, onLogin, onLogout }: AffiliateViewProps) {
  if (loggedAffiliate?.id) {
    return <AffiliateDashboardPro affiliateId={loggedAffiliate.id} onLogout={onLogout} />;
  }
  return <AffiliateLandingPage onLogin={onLogin} />;
}
