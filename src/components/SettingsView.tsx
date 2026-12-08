import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Cloud,
  Copy,
  Download,
  KeyRound,
  Link2,
  Lock,
  LogIn,
  LogOut,
  Share,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlink,
  Upload,
} from 'lucide-react';
import { useWorkoutStore } from '../context/WorkoutContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { toDateKey } from '../lib/dateUtils';
import { AppLogo } from './AppLogo';
import { BottomSheet } from './BottomSheet';
import { SyncBadge } from './SyncBadge';

const GOAL_OPTIONS = [3, 4, 5, 6];

export const SettingsView: React.FC = () => {
  const {
    profile,
    guestMode,
    syncStatus,
    preferences,
    updatePreferences,
    activateCoachWithSecret,
    linkToCoachByCode,
    unlinkCoach,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    exitGuestToAuth,
    signOut,
  } = useWorkoutStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [resetSheetOpen, setResetSheetOpen] = useState(false);
  const [adminSheetOpen, setAdminSheetOpen] = useState(false);
  const [adminSecret, setAdminSecret] = useState('');
  const [adminError, setAdminError] = useState('');

  const [coachCodeInput, setCoachCodeInput] = useState('');
  const [coachLinkError, setCoachLinkError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [feedbackSheet, setFeedbackSheet] = useState<{
    open: boolean;
    title: string;
    message: string;
  }>({ open: false, title: '', message: '' });

  const isLoggedInAccount = Boolean(profile && profile.uid !== 'guest');

  const handleCopyCoachCode = async () => {
    if (!profile?.coachCode) return;
    try {
      await navigator.clipboard.writeText(profile.coachCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleActivateCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError('');
    const res = await activateCoachWithSecret(adminSecret);
    if (!res.ok) {
      setAdminError(res.error || 'Doğrulama başarısız.');
    } else {
      setAdminSecret('');
      setAdminSheetOpen(false);
      setFeedbackSheet({
        open: true,
        title: 'Antrenör Hesabı Aktif',
        message: 'Yönetici yetkiniz tanımlandı. Alt menüden Öğrenciler sekmesine erişebilirsiniz.',
      });
    }
  };

  const handleLinkCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    setCoachLinkError('');
    const res = await linkToCoachByCode(coachCodeInput);
    if (!res.ok) {
      setCoachLinkError(res.error || 'Bağlantı kurulamadı.');
    } else {
      setCoachCodeInput('');
      setFeedbackSheet({
        open: true,
        title: 'Antrenöre Bağlanıldı',
        message: 'Antrenmanlarınız artık antrenörünüz tarafından takip edilebilir.',
      });
    }
  };

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `demir-yedek-${toDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackupJson(text);
      if (res.ok) {
        setFeedbackSheet({
          open: true,
          title: 'Yedek Yüklendi',
          message: 'Antrenman geçmişiniz ve ayarlarınız başarıyla geri yüklendi.',
        });
      } else {
        setFeedbackSheet({
          open: true,
          title: 'Yükleme Başarısız',
          message: res.error || 'Dosya formatı geçersiz.',
        });
      }
    } catch {
      setFeedbackSheet({
        open: true,
        title: 'Hata',
        message: 'Seçilen dosya okunamadı.',
      });
    }
  };

  return (
    <div className="space-y-6 pt-safe">
      <header>
        <h1 className="text-[26px] font-bold tracking-tight text-white leading-tight">
          Ayarlar
        </h1>
        <p className="text-[12px] text-[#8E8E93] font-medium mt-0.5">
          Üyelik, koç bağlantısı, antrenman tercihleri ve yedekleme
        </p>
      </header>

      {/* Hesap Kartı */}
      <section className="space-y-2">
        <h2 className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium px-1">
          HESAP & ÜYELİK
        </h2>
        <div className="obsidian-card rounded-[24px] p-4 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${
                  profile?.role === 'coach'
                    ? 'bg-[#FFD60A]/15 border-[#FFD60A]/30 text-[#FFD60A]'
                    : 'bg-[#7C5CFF]/15 border-[#7C5CFF]/30 text-[#A78BFA]'
                }`}
              >
                {profile?.role === 'coach' ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : (
                  <Cloud className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-white leading-snug truncate">
                  {isLoggedInAccount
                    ? profile?.displayName || `@${profile?.username}`
                    : guestMode
                    ? 'Misafir Modu'
                    : 'Yerel Mod'}
                </div>
                <div className="text-[12px] text-[#8E8E93] mt-0.5 truncate">
                  {isLoggedInAccount
                    ? `@${profile?.username} • ${
                        profile?.role === 'coach' ? 'Antrenör' : 'Sporcu'
                      }`
                    : isFirebaseConfigured
                    ? 'Bulut eşitleme için giriş yapabilirsiniz'
                    : 'Yerel çoklu hesap aktif'}
                </div>
              </div>
            </div>
            <SyncBadge status={syncStatus} />
          </div>

          {isLoggedInAccount && (
            <div className="pt-2 border-t border-white/[0.06] space-y-3">
              {/* Antrenör ise Koç Kodu */}
              {profile?.role === 'coach' && profile.coachCode && (
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#FFD60A]/10 border border-[#FFD60A]/25">
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.08em] text-[#FFD60A] font-semibold">
                      KOÇ DAVET KODUNUZ
                    </div>
                    <div className="text-[16px] font-bold tracking-wider tabular-nums text-white">
                      {profile.coachCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyCoachCode()}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFD60A]/20 text-[#FFD60A] text-[12px] font-semibold active:scale-[0.95] transition-all"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Öğrenci ise Koç Bağlantısı */}
              {profile?.role === 'student' && (
                <div className="space-y-2">
                  {profile.coachId ? (
                    <div className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-[#0A84FF]/10 border border-[#0A84FF]/25">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase tracking-[0.08em] text-[#409CFF] font-semibold">
                          BAĞLI ANTRENÖR
                        </div>
                        <div className="text-[14px] font-semibold text-white truncate">
                          {profile.coachName || 'Antrenör'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void unlinkCoach()}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/[0.06] text-[#FF453A] text-[12px] font-medium active:scale-[0.95] transition-all shrink-0"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Ayrıl</span>
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleLinkCoach} className="space-y-2">
                      <div className="flex gap-2">
                        <div className="relative flex-1 min-w-0">
                          <KeyRound className="w-4 h-4 text-[#8E8E93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            type="text"
                            value={coachCodeInput}
                            onChange={(e) =>
                              setCoachCodeInput(e.target.value.toUpperCase())
                            }
                            placeholder="Koç kodu gir (ör. MRC-4X2K)"
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#1C1C24] border border-white/[0.07] text-white placeholder-[#8E8E93]/55 uppercase outline-none focus:ring-1 focus:ring-[#0A84FF]/60"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-3.5 rounded-xl bg-[#0A84FF] text-white text-[13px] font-semibold flex items-center gap-1.5 active:scale-[0.96] transition-all shrink-0"
                        >
                          <Link2 className="w-4 h-4" />
                          <span>Bağlan</span>
                        </button>
                      </div>
                      {coachLinkError && (
                        <p className="text-[12px] text-[#FF6961] px-1">
                          {coachLinkError}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="pt-2 border-t border-white/[0.06]">
            {isLoggedInAccount ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#1C1C24] hover:bg-white/[0.08] text-[#FF453A] font-medium text-[14px] active:scale-[0.98] transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Çıkış Yap</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={exitGuestToAuth}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-[#0A84FF]/15 border border-[#0A84FF]/30 text-[#409CFF] font-semibold text-[14px] active:scale-[0.98] transition-all"
              >
                <LogIn className="w-4 h-4" />
                <span>Giriş Yap / Üye Ol</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Antrenman Tercihleri */}
      <section className="space-y-2">
        <h2 className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium px-1">
          ANTRENMAN TERCİHLERİ
        </h2>
        <div className="obsidian-card rounded-[24px] divide-y divide-white/[0.06]">
          {/* Haftalık Hedef Gün */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[14px] font-medium text-white">
                Haftalık Hedef Gün
              </span>
              <span className="text-[13px] font-semibold tabular-nums text-[#00E599]">
                {preferences.weeklyGoalDays || 4} gün / hafta
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {GOAL_OPTIONS.map((g) => {
                const selected = (preferences.weeklyGoalDays || 4) === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => updatePreferences({ weeklyGoalDays: g })}
                    className={`py-2 rounded-xl text-[13px] font-semibold tabular-nums border transition-all active:scale-[0.95] ${
                      selected
                        ? 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/40'
                        : 'bg-[#171823] text-[#8E8E93] border-white/[0.05]'
                    }`}
                  >
                    {g} Gün
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ağırlık Birimi Segmented Control */}
          <div className="p-4 flex items-center justify-between gap-3">
            <span className="text-[14px] font-medium text-white">
              Ağırlık Birimi
            </span>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-[#1C1C24] border border-white/[0.06] w-[124px]">
              {(['KG', 'LB'] as const).map((unit) => {
                const active = preferences.weightUnit === unit;
                return (
                  <button
                    key={unit}
                    type="button"
                    onClick={() => updatePreferences({ weightUnit: unit })}
                    className={`relative py-1 rounded-lg text-[12px] font-semibold transition-colors ${
                      active ? 'text-white' : 'text-[#8E8E93]'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="unit-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#2C2C36] border border-white/10"
                      />
                    )}
                    <span className="relative z-10">{unit}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Veri & Yedekleme */}
      <section className="space-y-2">
        <h2 className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium px-1">
          VERİ & YEDEKLEME
        </h2>
        <div className="obsidian-card rounded-[24px] divide-y divide-white/[0.06]">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-white/[0.02] active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3">
              <Download className="w-4 h-4 text-[#0A84FF]" />
              <span className="text-[14px] font-medium text-white">
                JSON Yedek İndir
              </span>
            </div>
            <span className="text-[12px] text-[#8E8E93]">Dışa Aktar</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-white/[0.02] active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3">
              <Upload className="w-4 h-4 text-[#30D158]" />
              <span className="text-[14px] font-medium text-white">
                JSON Yedekten Yükle
              </span>
            </div>
            <span className="text-[12px] text-[#8E8E93]">İçe Aktar</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setResetSheetOpen(true)}
            className="w-full p-4 flex items-center justify-between text-left hover:bg-[#FF453A]/[0.05] active:scale-[0.99] transition-all"
          >
            <div className="flex items-center gap-3">
              <Trash2 className="w-4 h-4 text-[#FF453A]" />
              <span className="text-[14px] font-semibold text-[#FF453A]">
                Tüm Verileri Sıfırla
              </span>
            </div>
          </button>
        </div>
      </section>

      {/* iPhone Ana Ekrana Ekle İpucu & Gizli Yönetici Aktivasyonu */}
      <section className="obsidian-card-subtle rounded-[24px] p-4 space-y-3">
        <div className="flex items-start gap-3.5">
          <AppLogo size={46} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[14px] font-semibold text-white">
                Meric&apos;s Workout
              </span>
              <span className="text-[11px] text-[#8E8E93] tabular-nums">v1.3</span>
            </div>
            <p className="text-[12px] text-[#8E8E93] mt-1 leading-relaxed flex flex-wrap items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-[#0A84FF] inline shrink-0" />
              <span>
                iPhone&apos;da tam ekran uygulama için Safari alt menüsünden{' '}
                <Share className="w-3 h-3 inline text-white/80" />{' '}
                <strong className="text-white/90 font-medium">
                  Paylaş &rarr; Ana Ekrana Ekle
                </strong>{' '}
                seçeneğini kullanın.
              </span>
            </p>
          </div>
        </div>

        {isLoggedInAccount && profile?.role !== 'coach' && (
          <div className="pt-2.5 border-t border-white/[0.06] flex justify-end">
            <button
              type="button"
              onClick={() => {
                setAdminError('');
                setAdminSecret('');
                setAdminSheetOpen(true);
              }}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#8E8E93] hover:text-white transition-colors"
            >
              <Lock className="w-3 h-3" />
              <span>Antrenör Aktivasyonu</span>
            </button>
          </div>
        )}
      </section>

      {/* Yönetici Aktivasyon Sheet'i */}
      <BottomSheet
        isOpen={adminSheetOpen}
        onClose={() => setAdminSheetOpen(false)}
        title="Antrenör Aktivasyonu"
        subtitle="Yönetici panelini açmak için gizli antrenör anahtarını girin."
      >
        <form onSubmit={handleActivateCoach} className="space-y-3 pb-4">
          <input
            type="password"
            value={adminSecret}
            onChange={(e) => setAdminSecret(e.target.value)}
            placeholder="Yönetici Anahtarı"
            autoFocus
            className="w-full px-4 py-3.5 rounded-2xl bg-[#1C1C24] border border-white/10 text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#FFD60A]/60"
          />
          {adminError && (
            <p className="text-[12px] text-[#FF6961] px-1">{adminError}</p>
          )}
          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-gradient-to-b from-[#FFD60A] to-[#E5B800] text-[#050507] font-bold text-[15px] active:scale-[0.97] transition-all"
          >
            Yetkiyi Aktifleştir
          </button>
        </form>
      </BottomSheet>

      {/* Sıfırlama Onay Sheet'i */}
      <BottomSheet
        isOpen={resetSheetOpen}
        onClose={() => setResetSheetOpen(false)}
        title="Tüm Verileri Sıfırla"
        subtitle="Tüm antrenman günleriniz ve hareket geçmişiniz kalıcı olarak silinecek. Bu işlem geri alınamaz."
      >
        <div className="space-y-2.5 pb-4">
          <button
            type="button"
            onClick={async () => {
              setResetSheetOpen(false);
              await resetAllData();
              setFeedbackSheet({
                open: true,
                title: 'Veriler Sıfırlandı',
                message: 'Uygulama temiz bir başlangıç için sıfırlandı.',
              });
            }}
            className="w-full py-3.5 rounded-2xl bg-[#FF453A] text-white font-semibold text-[15px] active:scale-[0.97] transition-all"
          >
            Evet, Tümünü Sil
          </button>
          <button
            type="button"
            onClick={() => setResetSheetOpen(false)}
            className="w-full py-3.5 rounded-2xl bg-[#1C1C24] text-white font-medium text-[15px] active:scale-[0.97] transition-all"
          >
            Vazgeç
          </button>
        </div>
      </BottomSheet>

      {/* Bilgi Geri Bildirim Sheet'i */}
      <BottomSheet
        isOpen={feedbackSheet.open}
        onClose={() => setFeedbackSheet((prev) => ({ ...prev, open: false }))}
        title={feedbackSheet.title}
        subtitle={feedbackSheet.message}
      >
        <div className="pb-4">
          <button
            type="button"
            onClick={() => setFeedbackSheet((prev) => ({ ...prev, open: false }))}
            className="w-full py-3.5 rounded-2xl bg-[#0A84FF] text-white font-semibold text-[15px] active:scale-[0.97] transition-all"
          >
            Tamam
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
