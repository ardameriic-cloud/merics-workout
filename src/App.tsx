import React, { useEffect, useState } from 'react';
import { CloudUpload } from 'lucide-react';
import { WorkoutProvider, useWorkoutStore } from './context/WorkoutContext';
import type { AppTab } from './types/workout';
import { AppLogo } from './components/AppLogo';
import { AuthScreen } from './components/AuthScreen';
import { BottomSheet } from './components/BottomSheet';
import { FloatingDock } from './components/FloatingDock';
import { ProgressView } from './components/ProgressView';
import { SettingsView } from './components/SettingsView';
import { StudentsView } from './components/StudentsView';
import { WeeklyView } from './components/WeeklyView';

const MainShell: React.FC = () => {
  const {
    profile,
    authLoading,
    guestMode,
    pendingMergeCount,
    mergeLocalToCloud,
    dismissMergePrompt,
  } = useWorkoutStore();

  const [activeTab, setActiveTab] = useState<AppTab>('weekly');
  const isCoach = profile?.role === 'coach';

  useEffect(() => {
    if (!isCoach && activeTab === 'students') {
      setActiveTab('weekly');
    }
  }, [isCoach, activeTab]);

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-[#06070B] flex flex-col items-center justify-center gap-4">
        <AppLogo size={64} className="animate-pulse" />
        <span className="text-[12px] uppercase tracking-[0.1em] text-[#8E8E93]">
          Yükleniyor
        </span>
      </div>
    );
  }

  if (!profile && !guestMode) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-dvh bg-[#06070B] text-white relative overflow-x-hidden">
      {/* Midnight Carbon Aurora Radyal Işık Geçişi */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-[380px] z-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 60% at 30% 0%, rgba(124, 92, 255, 0.14) 0%, rgba(0, 229, 153, 0.05) 50%, transparent 100%)',
        }}
      />

      {/* Ana İçerik Konteyneri */}
      <main className="relative z-10 w-full max-w-[460px] mx-auto px-4 pb-36">
        {activeTab === 'weekly' && <WeeklyView />}
        {activeTab === 'students' && isCoach && <StudentsView />}
        {activeTab === 'progress' && <ProgressView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>

      {/* Yüzen Buzlu Cam Alt Navigasyon */}
      <FloatingDock
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        isCoach={isCoach}
      />

      {/* Yerel Verileri Buluta Aktarma Onay Sheet'i */}
      <BottomSheet
        isOpen={pendingMergeCount > 0}
        onClose={dismissMergePrompt}
        title="Yerel Veriler Bulundu"
        subtitle={`Bu cihazda kayıtlı ${pendingMergeCount} günlük antrenman veriniz var. Bulut hesabınızla birleştirmek ister misiniz?`}
      >
        <div className="space-y-2.5 pb-4">
          <button
            type="button"
            onClick={() => void mergeLocalToCloud()}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(124,92,255,0.4)] active:scale-[0.97] transition-all"
          >
            <CloudUpload className="w-4 h-4" />
            <span>Evet, Buluta Aktar</span>
          </button>
          <button
            type="button"
            onClick={dismissMergePrompt}
            className="w-full py-3.5 rounded-2xl bg-[#171823] text-[#8E8E93] font-medium text-[15px] active:scale-[0.97] transition-all"
          >
            Şimdi Değil
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};

export function App() {
  return (
    <WorkoutProvider>
      <MainShell />
    </WorkoutProvider>
  );
}

export default App;
