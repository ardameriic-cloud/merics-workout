import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  AtSign,
  KeyRound,
  Lock,
  Sparkles,
  User,
  UserCheck,
} from 'lucide-react';
import { useWorkoutStore } from '../context/WorkoutContext';
import { AppLogo } from './AppLogo';

function translateAuthError(err: unknown): string {
  const code = (err as { code?: string; message?: string })?.code || '';
  switch (code) {
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Kullanıcı adı veya şifre hatalı.';
    case 'auth/email-already-in-use':
    case 'custom/username-taken':
      return 'Bu kullanıcı adı zaten alınmış.';
    case 'auth/weak-password':
      return 'Şifre en az 6 karakter olmalıdır.';
    case 'auth/network-request-failed':
      return 'İnternet bağlantısı kurulamadı.';
    case 'custom/invalid-coach-code':
      return 'Girilen koç davet kodu bulunamadı.';
    case 'custom/invalid-username':
      return (err as { message?: string })?.message || 'Geçersiz kullanıcı adı.';
    default:
      return (err as { message?: string })?.message || 'Giriş yapılırken bir hata oluştu.';
  }
}

export const AuthScreen: React.FC = () => {
  const { signInUsername, registerUsername, continueAsGuest } = useWorkoutStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [coachCode, setCoachCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Lütfen kullanıcı adı ve şifre alanlarını doldurun.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        await signInUsername(username, password);
      } else {
        await registerUsername({
          username,
          password,
          displayName,
          coachCode,
        });
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-10 relative overflow-hidden bg-[#06070B]">
      {/* Çift Katmanlı Violet + Mint Aurora Işık */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[440px]"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 35% 0%, rgba(124, 92, 255, 0.24) 0%, rgba(0, 229, 153, 0.08) 55%, transparent 100%)',
        }}
      />
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-[280px]"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 70% 100%, rgba(0, 229, 153, 0.08) 0%, transparent 100%)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        className="w-full max-w-[400px] relative z-10 space-y-6"
      >
        {/* Hero Logo & Tipografi */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4">
            <div className="absolute -inset-4 rounded-full bg-gradient-to-tr from-[#7C5CFF]/35 to-[#00E599]/25 blur-2xl" />
            <AppLogo size={82} className="relative ring-1 ring-white/15" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#7C5CFF]/12 border border-[#7C5CFF]/30 text-[11px] font-medium text-[#C4B5FD] mb-2.5">
            <Sparkles className="w-3 h-3 text-[#00E599]" />
            <span>Kişisel Antrenman Stüdyosu</span>
          </div>
          <h1 className="text-[30px] font-bold tracking-tight text-white leading-none">
            Meric&apos;s Workout
          </h1>
          <p className="text-[13px] text-[#8E8E93] mt-2 max-w-[260px] leading-relaxed">
            Kullanıcı adınla giriş yap, antrenmanlarını kaydet ve gelişimini izle.
          </p>
        </div>

        {/* Cam Giriş Kartı */}
        <div className="obsidian-card rounded-[28px] p-5 space-y-4">
          {/* Giriş / Üye Ol Segmented Control */}
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#101119] border border-white/[0.07]">
            {(
              [
                { id: 'login', label: 'Giriş Yap' },
                { id: 'register', label: 'Üye Ol' },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    setError('');
                  }}
                  className={`relative py-2.5 rounded-xl text-[13px] font-semibold transition-colors ${
                    active ? 'text-white' : 'text-[#8E8E93]'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="auth-mode-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-gradient-to-b from-[#2E2A4A] to-[#201E34] border border-[#7C5CFF]/35 shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <div className="relative">
                <User className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Adınız ve Soyadınız"
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#171823] border border-white/[0.08] text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
                />
              </div>
            )}

            <div className="relative">
              <AtSign className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="Kullanıcı adı (ör. ahmet_fit)"
                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#171823] border border-white/[0.08] text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Şifreniz"
                className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#171823] border border-white/[0.08] text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
              />
            </div>

            {mode === 'register' && (
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={coachCode}
                  onChange={(e) => setCoachCode(e.target.value.toUpperCase())}
                  placeholder="Koç Kodu (Varsa, ör. MRC-4X2K)"
                  className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#171823] border border-white/[0.08] text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all uppercase"
                />
              </div>
            )}

            {error && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#FF453A]/12 border border-[#FF453A]/25 text-[#FF6961] text-[12px] font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] via-[#6B4EFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_10px_28px_rgba(124,92,255,0.42),inset_0_1px_0_rgba(255,255,255,0.28)] disabled:opacity-50 active:scale-[0.97] transition-all"
            >
              <span>
                {loading
                  ? 'İşleniyor...'
                  : mode === 'login'
                  ? 'Giriş Yap'
                  : 'Hesap Oluştur'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        </div>

        {/* Hesapsız Devam Et */}
        <button
          type="button"
          onClick={continueAsGuest}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl text-[#8E8E93] hover:text-white text-[13px] font-medium active:scale-[0.98] transition-all"
        >
          <UserCheck className="w-4 h-4" />
          <span>Hesapsız Devam Et (Sadece Bu Cihaz)</span>
        </button>
      </motion.div>
    </div>
  );
};
