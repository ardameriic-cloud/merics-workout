import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Flame,
  MessageCircle,
  MessageSquare,
  Plus,
  Ruler,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useWorkoutStore } from '../context/WorkoutContext';
import {
  addDays,
  formatTurkishFullDate,
  formatWeekHeader,
  formatWeekSubrange,
  getWeekDays,
  toDateKey,
} from '../lib/dateUtils';
import {
  getPreviousPerformance,
  parseNumeric,
} from '../lib/workoutUtils';
import type { MuscleGroup, WorkoutExercise } from '../types/workout';
import { SyncBadge } from './SyncBadge';
import { ExerciseCard } from './ExerciseCard';
import { AddExerciseSheet } from './AddExerciseSheet';
import { CopyDaySheet } from './CopyDaySheet';
import { BodyMeasurementsSheet } from './BodyMeasurementsSheet';
import { ChatSheet } from './ChatSheet';
import { WorkoutSummarySheet } from './WorkoutSummarySheet';

export const WeeklyView: React.FC = () => {
  const {
    profile,
    workouts,
    catalog,
    preferences,
    messages,
    syncStatus,
    sendMessageToCoach,
    setDayTitle,
    setDayMeasurements,
    addExerciseToDay,
    updateExercise,
    moveExercise,
    deleteExercise,
    addSetToExercise,
    updateSet,
    deleteSet,
    copyDayToDate,
  } = useWorkoutStore();

  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [copySheetOpen, setCopySheetOpen] = useState(false);
  const [measurementsSheetOpen, setMeasurementsSheetOpen] = useState(false);
  const [summarySheetOpen, setSummarySheetOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<WorkoutExercise | null>(
    null
  );

  const weekDays = useMemo(() => getWeekDays(weekAnchor), [weekAnchor]);
  const weekTitle = useMemo(() => formatWeekHeader(weekAnchor), [weekAnchor]);
  const weekSubrange = useMemo(() => formatWeekSubrange(weekAnchor), [weekAnchor]);

  const currentDay = workouts[selectedDateKey];
  const exercises = currentDay?.exercises ?? [];

  // Haftalık Bento Özet İstatistikleri
  const weekStats = useMemo(() => {
    let activeDays = 0;
    let totalExercises = 0;
    let totalSets = 0;

    for (const wd of weekDays) {
      const day = workouts[wd.dateKey];
      if (!day || day.exercises.length === 0) continue;
      activeDays += 1;
      totalExercises += day.exercises.length;
      for (const ex of day.exercises) {
        for (const s of ex.sets) {
          const w = parseNumeric(s.weight);
          const r = parseNumeric(s.reps);
          if (s.completed || w > 0 || r > 0) {
            totalSets += 1;
          }
        }
      }
    }

    return { activeDays, totalExercises, totalSets };
  }, [weekDays, workouts]);

  const hasAnyPastDays = useMemo(() => {
    return Object.values(workouts).some(
      (d) => d.date !== selectedDateKey && d.exercises.length > 0
    );
  }, [workouts, selectedDateKey]);

  const handleShiftWeek = (deltaWeeks: number) => {
    const nextAnchor = addDays(weekAnchor, deltaWeeks * 7);
    setWeekAnchor(nextAnchor);
    const nextWeekDays = getWeekDays(nextAnchor);
    const todayKey = toDateKey(new Date());
    const hasToday = nextWeekDays.find((d) => d.dateKey === todayKey);
    setSelectedDateKey(hasToday ? todayKey : nextWeekDays[0].dateKey);
  };

  const handleAddOrEditSubmit = (name: string, muscleGroup: MuscleGroup) => {
    if (editingExercise) {
      updateExercise(selectedDateKey, editingExercise.id, { name, muscleGroup });
      setEditingExercise(null);
    } else {
      addExerciseToDay(selectedDateKey, name, muscleGroup);
    }
  };

  const goalDays = preferences.weeklyGoalDays || 4;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringProgress = Math.min(1, weekStats.activeDays / Math.max(1, goalDays));
  const ringDashOffset = ringCircumference * (1 - ringProgress);

  return (
    <div className="space-y-5">
      {/* Üst Header */}
      <header className="flex items-center justify-between gap-2 pt-safe">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-bold tracking-tight text-white leading-tight truncate">
              {weekTitle}
            </h1>
            {profile?.role === 'coach' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFD60A]/15 border border-[#FFD60A]/30 text-[#FFD60A] text-[10px] font-bold shrink-0">
                <ShieldCheck className="w-3 h-3" />
                Antrenör
              </span>
            )}
          </div>
          <p className="text-[12px] text-[#8E8E93] font-medium mt-0.5 truncate">
            {profile?.displayName
              ? `${profile.displayName} • ${weekSubrange}`
              : weekSubrange}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {profile?.role === 'student' && profile?.coachId && (
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              aria-label="Antrenörle Mesajlaş"
              className="relative w-9 h-9 rounded-full bg-[#7C5CFF]/15 border border-[#7C5CFF]/35 flex items-center justify-center text-[#C4B5FD] active:scale-[0.94] transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              {messages.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#00E599] ring-2 ring-[#06070B]" />
              )}
            </button>
          )}
          <SyncBadge status={syncStatus} compact />

          <div className="flex items-center rounded-full bg-[#171823] border border-white/[0.08] p-0.5">
            <button
              type="button"
              onClick={() => handleShiftWeek(-1)}
              aria-label="Önceki Hafta"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white active:scale-[0.92] transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => handleShiftWeek(1)}
              aria-label="Sonraki Hafta"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white active:scale-[0.92] transition-all"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Haftalık Gün Şeridi (Pzt - Paz) */}
      <div className="grid grid-cols-7 gap-1.5">
        {weekDays.map((day) => {
          const isSelected = day.dateKey === selectedDateKey;
          const hasWorkouts = (workouts[day.dateKey]?.exercises.length ?? 0) > 0;

          return (
            <button
              key={day.dateKey}
              type="button"
              onClick={() => setSelectedDateKey(day.dateKey)}
              className="relative flex flex-col items-center justify-center py-2.5 rounded-2xl transition-transform active:scale-[0.95]"
            >
              {isSelected ? (
                <motion.div
                  layoutId="week-day-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-2xl bg-gradient-to-b from-[#7C5CFF] to-[#5B3DF5] shadow-[0_8px_22px_rgba(124,92,255,0.48),inset_0_1px_0_rgba(255,255,255,0.3)]"
                />
              ) : (
                <div className="absolute inset-0 rounded-2xl bg-[#13141E]/90 border border-white/[0.07]" />
              )}

              {/* Bugün üst göstergesi */}
              <div className="relative z-10 h-1.5 flex items-center justify-center mb-0.5">
                {day.isToday && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-[#7C5CFF]'
                    }`}
                  />
                )}
              </div>

              <span
                className={`relative z-10 text-[10px] uppercase tracking-[0.06em] font-medium ${
                  isSelected ? 'text-white/90' : 'text-[#8E8E93]'
                }`}
              >
                {day.dayName}
              </span>

              <span
                className={`relative z-10 text-[15px] font-bold tabular-nums mt-0.5 ${
                  isSelected ? 'text-white' : 'text-white/90'
                }`}
              >
                {day.dayNumber}
              </span>

              {/* Antrenman yapılmış gün yeşil noktası */}
              <div className="relative z-10 h-2 flex items-center justify-center mt-1">
                {hasWorkouts && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isSelected
                        ? 'bg-[#30D158] shadow-[0_0_8px_#30D158]'
                        : 'bg-[#30D158] shadow-[0_0_6px_rgba(48,209,88,0.8)]'
                    }`}
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Antrenör Notu Banner'ı (Öğrenciye Koçtan Gelen Geri Bildirim) */}
      {profile?.role === 'student' && profile?.coachNote && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl bg-gradient-to-r from-[#0A84FF]/15 via-[#16161C] to-[#16161C] border border-[#0A84FF]/30 px-4 py-3 flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-xl bg-[#0A84FF]/20 flex items-center justify-center text-[#409CFF] shrink-0 mt-0.5">
            <MessageSquare className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#409CFF] font-semibold">
              {profile.coachName ? `${profile.coachName} — Antrenör Notu` : 'Antrenör Notu'}
            </div>
            <p className="text-[13px] text-white/95 mt-0.5 leading-snug">
              {profile.coachNote}
            </p>
          </div>
        </motion.div>
      )}

      {/* Apple Fitness+ Tarzı Hero Haftalık Özet */}
      <div className="obsidian-card rounded-[24px] p-4 flex items-center gap-4 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -left-8 -top-8 w-32 h-32 rounded-full"
          style={{
            background:
              ringProgress >= 1
                ? 'radial-gradient(circle, rgba(48,209,88,0.18) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(10,132,255,0.18) 0%, transparent 70%)',
          }}
        />

        {/* Dairesel Hedef Halkası */}
        <div className="relative w-16 h-16 flex items-center justify-center shrink-0">
          <svg
            className="w-16 h-16 -rotate-90 drop-shadow-[0_0_12px_rgba(124,92,255,0.4)]"
            viewBox="0 0 60 60"
          >
            <defs>
              <linearGradient id="goalRingBlue" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7C5CFF" />
                <stop offset="100%" stopColor="#00E599" />
              </linearGradient>
              <linearGradient id="goalRingGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#00E599" />
                <stop offset="100%" stopColor="#38BDF8" />
              </linearGradient>
            </defs>
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="5.5"
            />
            <motion.circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke={ringProgress >= 1 ? 'url(#goalRingGreen)' : 'url(#goalRingBlue)'}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              initial={{ strokeDashoffset: ringCircumference }}
              animate={{ strokeDashoffset: ringDashOffset }}
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[15px] font-bold tabular-nums text-white leading-none">
              {weekStats.activeDays}
              <span className="text-[11px] font-medium text-[#8E8E93]">/{goalDays}</span>
            </span>
          </div>
        </div>

        {/* Sağ Metrikler */}
        <div className="flex-1 grid grid-cols-2 gap-3 min-w-0">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium flex items-center gap-1">
              <Flame className="w-3 h-3 text-[#FF9F0A]" />
              <span>TOPLAM SET</span>
            </div>
            <div className="text-[22px] font-bold tabular-nums tracking-tight text-white mt-0.5">
              {weekStats.totalSets}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              HAREKET
            </div>
            <div className="text-[22px] font-bold tabular-nums tracking-tight text-white mt-0.5">
              {weekStats.totalExercises}
            </div>
          </div>
        </div>
      </div>

      {/* Seçili Gün Tarihi, Gün Başlığı & İsteğe Bağlı Vücut Ölçüleri */}
      <div className="space-y-2.5 px-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              {formatTurkishFullDate(selectedDateKey)}
            </div>
            <input
              type="text"
              value={currentDay?.title ?? ''}
              onChange={(e) => setDayTitle(selectedDateKey, e.target.value)}
              placeholder="Gün başlığı ekle (ör. Push A, Sırt & Biceps)"
              className="w-full mt-0.5 bg-transparent text-white font-semibold tracking-tight placeholder-[#8E8E93]/45 outline-none focus:text-[#A78BFA] transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => setMeasurementsSheetOpen(true)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#171823] hover:bg-[#1E1F2D] border border-white/[0.08] text-[12px] font-medium text-[#00E599] active:scale-[0.95] transition-all"
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Ölçüler</span>
          </button>
        </div>

        {/* Girilmiş Vücut Ölçüleri Özeti */}
        {currentDay?.measurements &&
          Object.values(currentDay.measurements).some((v) => v && v.trim() !== '') && (
            <button
              type="button"
              onClick={() => setMeasurementsSheetOpen(true)}
              className="w-full text-left px-3.5 py-2 rounded-2xl bg-[#00E599]/8 border border-[#00E599]/20 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] tabular-nums text-white/90"
            >
              {currentDay.measurements.weightKg && (
                <span>
                  <strong className="text-[#00E599]">Kilo:</strong>{' '}
                  {currentDay.measurements.weightKg} kg
                </span>
              )}
              {currentDay.measurements.bodyFatPct && (
                <span>
                  <strong className="text-[#00E599]">Yağ:</strong> %
                  {currentDay.measurements.bodyFatPct}
                </span>
              )}
              {currentDay.measurements.waistCm && (
                <span>
                  <strong className="text-[#00E599]">Bel:</strong>{' '}
                  {currentDay.measurements.waistCm} cm
                </span>
              )}
              {currentDay.measurements.armCm && (
                <span>
                  <strong className="text-[#00E599]">Kol:</strong>{' '}
                  {currentDay.measurements.armCm} cm
                </span>
              )}
              {currentDay.measurements.chestCm && (
                <span>
                  <strong className="text-[#00E599]">Göğüs:</strong>{' '}
                  {currentDay.measurements.chestCm} cm
                </span>
              )}
              {currentDay.measurements.shoulderCm && (
                <span>
                  <strong className="text-[#00E599]">Omuz:</strong>{' '}
                  {currentDay.measurements.shoulderCm} cm
                </span>
              )}
              {currentDay.measurements.legCm && (
                <span>
                  <strong className="text-[#00E599]">Bacak:</strong>{' '}
                  {currentDay.measurements.legCm} cm
                </span>
              )}
            </button>
          )}
      </div>

      {/* Hareket Kartları veya Boş Ekran */}
      {exercises.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="obsidian-card rounded-[28px] px-6 py-11 flex flex-col items-center text-center relative overflow-hidden"
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-40"
            style={{
              background:
                'radial-gradient(circle at 50% 25%, rgba(124, 92, 255, 0.18) 0%, transparent 70%)',
            }}
          />
          <div className="relative w-16 h-16 rounded-3xl bg-gradient-to-b from-[#7C5CFF]/25 to-[#00E599]/10 border border-[#7C5CFF]/35 flex items-center justify-center mb-4 shadow-[0_0_36px_rgba(124,92,255,0.32)]">
            <Dumbbell className="w-8 h-8 text-[#A78BFA]" />
          </div>
          <h2 className="text-[18px] font-semibold tracking-tight text-white">
            Bu gün henüz boş
          </h2>
          <p className="text-[13px] text-[#8E8E93] max-w-[260px] mt-1.5 leading-relaxed">
            Kendi antrenmanını oluşturmak için ilk hareketini ekle veya geçmiş bir günü kopyala.
          </p>

          <div className="w-full max-w-[260px] space-y-2.5 mt-6">
            <button
              type="button"
              onClick={() => {
                setEditingExercise(null);
                setAddSheetOpen(true);
              }}
              className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(124,92,255,0.42),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Hareket Ekle</span>
            </button>

            {hasAnyPastDays && (
              <button
                type="button"
                onClick={() => setCopySheetOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-[#1C1C24] border border-white/[0.08] text-white/90 font-medium text-[14px] active:scale-[0.97] transition-all"
              >
                <Copy className="w-4 h-4 text-[#8E8E93]" />
                <span>Geçmiş Günden Kopyala</span>
              </button>
            )}
          </div>
        </motion.div>
      ) : (
        <div className="space-y-3.5">
          <AnimatePresence initial={false}>
            {exercises.map((exercise, idx) => {
              const prev = getPreviousPerformance(
                workouts,
                exercise.normalizedName,
                selectedDateKey
              );
              return (
                <ExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  index={idx}
                  totalCount={exercises.length}
                  weightUnit={preferences.weightUnit}
                  previousSets={prev?.sets ?? null}
                  onUpdateSet={(setId, updates) =>
                    updateSet(selectedDateKey, exercise.id, setId, updates)
                  }
                  onAddSet={() => addSetToExercise(selectedDateKey, exercise.id)}
                  onDeleteSet={(setId) =>
                    deleteSet(selectedDateKey, exercise.id, setId)
                  }
                  onUpdateNote={(note) =>
                    updateExercise(selectedDateKey, exercise.id, { note })
                  }
                  onEdit={() => {
                    setEditingExercise(exercise);
                    setAddSheetOpen(true);
                  }}
                  onMove={(dir) => moveExercise(selectedDateKey, exercise.id, dir)}
                  onDelete={() => deleteExercise(selectedDateKey, exercise.id)}
                />
              );
            })}
          </AnimatePresence>

          {/* Alt Hareket Ekle Butonu */}
          <div className="pt-1 flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingExercise(null);
                setAddSheetOpen(true);
              }}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(124,92,255,0.4),inset_0_1px_0_rgba(255,255,255,0.25)] active:scale-[0.97] transition-all"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Hareket Ekle</span>
            </button>

            {hasAnyPastDays && (
              <button
                type="button"
                onClick={() => setCopySheetOpen(true)}
                aria-label="Geçmiş Günden Kopyala"
                className="px-4 rounded-2xl bg-[#1C1C24] border border-white/[0.08] text-white/90 flex items-center justify-center active:scale-[0.97] transition-all"
              >
                <Copy className="w-4 h-4 text-[#8E8E93]" />
              </button>
            )}
          </div>

          {/* İdman Sonu Özeti Butonu */}
          <button
            type="button"
            onClick={() => setSummarySheetOpen(true)}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#00E599]/14 hover:bg-[#00E599]/20 border border-[#00E599]/35 text-[#00E599] font-semibold text-[15px] active:scale-[0.97] transition-all"
          >
            <Trophy className="w-4 h-4" />
            <span>İdman Özeti (Kalori & Ölçüler)</span>
          </button>
        </div>
      )}

      {/* Hareket Ekle / Düzenle Bottom Sheet */}
      <AddExerciseSheet
        isOpen={addSheetOpen}
        onClose={() => {
          setAddSheetOpen(false);
          setEditingExercise(null);
        }}
        catalog={catalog}
        weightUnit={preferences.weightUnit}
        onSubmit={handleAddOrEditSubmit}
        editInitial={
          editingExercise
            ? {
                name: editingExercise.name,
                muscleGroup: editingExercise.muscleGroup,
              }
            : null
        }
      />

      {/* Geçmiş Günden Kopyala Sheet */}
      <CopyDaySheet
        isOpen={copySheetOpen}
        onClose={() => setCopySheetOpen(false)}
        workouts={workouts}
        currentDateKey={selectedDateKey}
        onCopyDay={(sourceDateKey) => copyDayToDate(sourceDateKey, selectedDateKey)}
      />

      {/* İsteğe Bağlı Vücut Ölçüleri Sheet */}
      <BodyMeasurementsSheet
        isOpen={measurementsSheetOpen}
        onClose={() => setMeasurementsSheetOpen(false)}
        initial={currentDay?.measurements}
        dateLabel={formatTurkishFullDate(selectedDateKey)}
        onSave={(measurements) => setDayMeasurements(selectedDateKey, measurements)}
      />

      {/* İdman Sonu Özeti Sheet */}
      <WorkoutSummarySheet
        isOpen={summarySheetOpen}
        onClose={() => setSummarySheetOpen(false)}
        dateLabel={formatTurkishFullDate(selectedDateKey)}
        dayTitle={currentDay?.title}
        userName={profile?.displayName}
        exercises={exercises}
        measurements={currentDay?.measurements}
        onEditMeasurements={() => setMeasurementsSheetOpen(true)}
      />

      {/* Antrenörle Mesajlaşma Sheet */}
      {profile?.role === 'student' && profile?.coachId && (
        <ChatSheet
          isOpen={chatOpen}
          onClose={() => setChatOpen(false)}
          title={profile.coachName || 'Antrenör'}
          subtitle="Antrenörünle birebir mesajlaşma"
          currentUid={profile.uid}
          messages={messages}
          onSend={sendMessageToCoach}
        />
      )}
    </div>
  );
};
