import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Flame,
  MessageCircle,
  MessageSquare,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
} from 'lucide-react';
import { useWorkoutStore } from '../context/WorkoutContext';
import {
  addDays,
  formatTurkishFullDate,
  formatTurkishShortDate,
  formatWeekHeader,
  getWeekDays,
  toDateKey,
} from '../lib/dateUtils';
import {
  createId,
  estimateCardioCalories,
  estimateWorkoutCalories,
  formatNumberTR,
  isCardioExercise,
  parseNumeric,
} from '../lib/workoutUtils';
import {
  MUSCLE_GROUP_STYLES,
  type ChatMessage,
  type MuscleGroup,
  type StudentRecord,
} from '../types/workout';
import { AddExerciseSheet } from './AddExerciseSheet';
import { ChatSheet } from './ChatSheet';

function computeWeeklyStats(student: StudentRecord, weekAnchor: Date) {
  const days = getWeekDays(weekAnchor);
  let activeDays = 0;
  let totalExercises = 0;
  let totalSets = 0;

  for (const d of days) {
    const wDay = student.workouts[d.dateKey];
    if (!wDay || wDay.exercises.length === 0) continue;
    activeDays += 1;
    totalExercises += wDay.exercises.length;
    for (const ex of wDay.exercises) {
      for (const s of ex.sets) {
        const w = parseNumeric(s.weight);
        const r = parseNumeric(s.reps);
        if (s.completed || w > 0 || r > 0) {
          totalSets += 1;
        }
      }
    }
  }

  const allDates = Object.keys(student.workouts)
    .filter((k) => (student.workouts[k]?.exercises.length ?? 0) > 0)
    .sort((a, b) => (a > b ? -1 : 1));

  return {
    activeDays,
    totalExercises,
    totalSets,
    lastWorkoutDate: allDates[0] ?? null,
  };
}

export const StudentsView: React.FC = () => {
  const {
    profile,
    students,
    preferences,
    updateStudentCoachNote,
    sendMessageToStudent,
    subscribeStudentMessages,
    setStudentDayTitle,
    assignExerciseToStudent,
    updateStudentExerciseSets,
    deleteStudentExercise,
  } = useWorkoutStore();

  const [search, setSearch] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [selectedStudentUid, setSelectedStudentUid] = useState<string | null>(null);

  // Öğrenci detay görünümü state'leri
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);
  const [assignSheetOpen, setAssignSheetOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [studentMessages, setStudentMessages] = useState<ChatMessage[]>([]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.profile.uid === selectedStudentUid) ?? null,
    [students, selectedStudentUid]
  );

  // Seçili öğrencinin mesajlarını gerçek zamanlı dinle
  useEffect(() => {
    if (!selectedStudentUid) {
      setStudentMessages([]);
      return;
    }
    const unsub = subscribeStudentMessages(selectedStudentUid, (msgs) => {
      setStudentMessages(msgs);
    });
    return () => unsub();
  }, [selectedStudentUid, subscribeStudentMessages]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    if (!q) return students;
    return students.filter(
      (s) =>
        s.profile.displayName.toLocaleLowerCase('tr-TR').includes(q) ||
        s.profile.username.toLocaleLowerCase('tr-TR').includes(q)
    );
  }, [students, search]);

  const handleCopyCode = async () => {
    if (!profile?.coachCode) return;
    try {
      await navigator.clipboard.writeText(profile.coachCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // clipboard fallback ignored
    }
  };

  const openStudentDetail = (student: StudentRecord) => {
    setSelectedStudentUid(student.profile.uid);
    setNoteDraft(student.profile.coachNote ?? '');
    setNoteSaved(false);
    setWeekAnchor(new Date());
    setSelectedDateKey(toDateKey(new Date()));
  };

  // Öğrenci Detay Görünümü
  if (selectedStudent) {
    const weekDays = getWeekDays(weekAnchor);
    const weekTitle = formatWeekHeader(weekAnchor);
    const stats = computeWeeklyStats(selectedStudent, weekAnchor);
    const dayData = selectedStudent.workouts[selectedDateKey];
    const dayExercises = dayData?.exercises ?? [];
    const catalogEntries = Object.values(selectedStudent.catalog).sort(
      (a, b) => b.maxWeight - a.maxWeight
    );

    const handleShiftWeek = (delta: number) => {
      const next = addDays(weekAnchor, delta * 7);
      setWeekAnchor(next);
      const nextDays = getWeekDays(next);
      const todayKey = toDateKey(new Date());
      const hasToday = nextDays.find((d) => d.dateKey === todayKey);
      setSelectedDateKey(hasToday ? todayKey : nextDays[0].dateKey);
    };

    const handleSaveNote = async () => {
      await updateStudentCoachNote(selectedStudent.profile.uid, noteDraft.trim());
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 2000);
    };

    const handleAssignExercise = (name: string, muscleGroup: MuscleGroup) => {
      void assignExerciseToStudent(
        selectedStudent.profile.uid,
        selectedDateKey,
        name,
        muscleGroup
      );
    };

    return (
      <div className="space-y-5 pt-safe">
        {/* Üst Geri Barı + Mesajlaşma Butonu */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedStudentUid(null)}
              className="w-10 h-10 rounded-full bg-[#1C1C24] border border-white/[0.08] flex items-center justify-center text-white active:scale-[0.94] transition-all shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[20px] font-bold tracking-tight text-white truncate">
                {selectedStudent.profile.displayName}
              </h1>
              <p className="text-[12px] text-[#8E8E93] truncate">
                @{selectedStudent.profile.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setChatOpen(true)}
            className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#7C5CFF]/15 border border-[#7C5CFF]/35 text-[#C4B5FD] text-[12px] font-semibold active:scale-[0.95] transition-all shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Mesajlaş</span>
            {studentMessages.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#00E599] text-[#050709] text-[10px] font-bold tabular-nums">
                {studentMessages.length}
              </span>
            )}
          </button>
        </div>

        {/* Antrenör Notu / Geri Bildirim */}
        <div className="obsidian-card rounded-[24px] p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              <MessageSquare className="w-3.5 h-3.5 text-[#FFD60A]" />
              <span>SABİT ANTRENÖR NOTU</span>
            </div>
            {noteSaved && (
              <span className="text-[11px] text-[#30D158] font-semibold">
                Kaydedildi ✓
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Örn: Bu hafta squat derinliğine odaklanalım..."
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[#1C1C24] border border-white/[0.07] text-white placeholder-[#8E8E93]/55 outline-none focus:ring-1 focus:ring-[#7C5CFF]/60"
            />
            <button
              type="button"
              onClick={() => void handleSaveNote()}
              aria-label="Notu Gönder"
              className="px-4 rounded-xl bg-[#7C5CFF] text-white font-semibold flex items-center justify-center active:scale-[0.95] transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Haftalık Özet */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              AKTİF GÜN
            </div>
            <div className="text-[19px] font-bold tabular-nums text-white mt-1">
              {stats.activeDays}
              <span className="text-[12px] text-[#8E8E93]">/7</span>
            </div>
          </div>
          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              TOPLAM SET
            </div>
            <div className="text-[19px] font-bold tabular-nums text-white mt-1">
              {stats.totalSets}
            </div>
          </div>
          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              HAREKET
            </div>
            <div className="text-[19px] font-bold tabular-nums text-white mt-1">
              {stats.totalExercises}
            </div>
          </div>
        </div>

        {/* Hafta Geçişi + 7 Günlük Şerit */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[15px] font-semibold text-white">{weekTitle}</span>
            <div className="flex items-center rounded-full bg-[#1C1C24] border border-white/[0.08] p-0.5">
              <button
                type="button"
                onClick={() => handleShiftWeek(-1)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleShiftWeek(1)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-white"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => {
              const isSelected = day.dateKey === selectedDateKey;
              const hasWorkouts =
                (selectedStudent.workouts[day.dateKey]?.exercises.length ?? 0) > 0;

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(day.dateKey)}
                  className={`relative flex flex-col items-center justify-center py-2 rounded-2xl border transition-all ${
                    isSelected
                      ? 'bg-[#7C5CFF] border-[#7C5CFF] text-white shadow-[0_6px_18px_rgba(124,92,255,0.45)]'
                      : 'bg-[#13141E] border-white/[0.06] text-white/90'
                  }`}
                >
                  <span
                    className={`text-[10px] uppercase ${
                      isSelected ? 'text-white/90' : 'text-[#8E8E93]'
                    }`}
                  >
                    {day.dayName}
                  </span>
                  <span className="text-[14px] font-bold tabular-nums mt-0.5">
                    {day.dayNumber}
                  </span>
                  <div className="h-2 flex items-center justify-center mt-0.5">
                    {hasWorkouts && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#30D158] shadow-[0_0_6px_#30D158]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Seçili Günün Antrenmanı + Antrenör İdman Yazma */}
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-2 px-1">
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
                {formatTurkishFullDate(selectedDateKey)}
              </div>
              <input
                type="text"
                value={dayData?.title ?? ''}
                onChange={(e) =>
                  void setStudentDayTitle(
                    selectedStudent.profile.uid,
                    selectedDateKey,
                    e.target.value
                  )
                }
                placeholder="Öğrenci için gün başlığı yaz (ör. Push Day)"
                className="w-full mt-0.5 bg-transparent text-white font-semibold tracking-tight placeholder-[#8E8E93]/45 outline-none focus:text-[#A78BFA]"
              />
            </div>

            {dayExercises.length > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF9F0A]/12 border border-[#FF9F0A]/25 text-[#FFB340] text-[12px] font-bold tabular-nums shrink-0">
                <Flame className="w-3.5 h-3.5 text-[#FF9F0A]" />
                <span>{estimateWorkoutCalories(dayExercises).totalCalories} kcal</span>
              </div>
            )}
          </div>

          {dayData?.measurements &&
            Object.values(dayData.measurements).some((v) => v && v.trim() !== '') && (
              <div className="px-3.5 py-2 rounded-2xl bg-[#00E599]/8 border border-[#00E599]/20 flex flex-wrap gap-x-3 gap-y-1 text-[12px] tabular-nums text-white/90">
                {dayData.measurements.weightKg && (
                  <span>
                    <strong className="text-[#00E599]">Kilo:</strong>{' '}
                    {dayData.measurements.weightKg} kg
                  </span>
                )}
                {dayData.measurements.bodyFatPct && (
                  <span>
                    <strong className="text-[#00E599]">Yağ:</strong> %
                    {dayData.measurements.bodyFatPct}
                  </span>
                )}
                {dayData.measurements.waistCm && (
                  <span>
                    <strong className="text-[#00E599]">Bel:</strong>{' '}
                    {dayData.measurements.waistCm} cm
                  </span>
                )}
                {dayData.measurements.armCm && (
                  <span>
                    <strong className="text-[#00E599]">Kol:</strong>{' '}
                    {dayData.measurements.armCm} cm
                  </span>
                )}
                {dayData.measurements.chestCm && (
                  <span>
                    <strong className="text-[#00E599]">Göğüs:</strong>{' '}
                    {dayData.measurements.chestCm} cm
                  </span>
                )}
                {dayData.measurements.shoulderCm && (
                  <span>
                    <strong className="text-[#00E599]">Omuz:</strong>{' '}
                    {dayData.measurements.shoulderCm} cm
                  </span>
                )}
                {dayData.measurements.legCm && (
                  <span>
                    <strong className="text-[#00E599]">Bacak:</strong>{' '}
                    {dayData.measurements.legCm} cm
                  </span>
                )}
              </div>
            )}

          {dayExercises.length === 0 ? (
            <div className="obsidian-card-subtle rounded-2xl p-6 text-center space-y-3">
              <p className="text-[13px] text-[#8E8E93]">
                Bu tarihte kayıtlı antrenman yok. Öğrencine hemen program yazabilirsin.
              </p>
              <button
                type="button"
                onClick={() => setAssignSheetOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white text-[13px] font-semibold active:scale-[0.96] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Öğrenciye Hareket Yaz</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {dayExercises.map((ex) => {
                const style = MUSCLE_GROUP_STYLES[ex.muscleGroup];
                const cardio = isCardioExercise(ex.name, ex.muscleGroup);
                const doneCount = ex.sets.filter((s) => s.completed).length;
                const allDone = ex.sets.length > 0 && doneCount === ex.sets.length;

                return (
                  <div
                    key={ex.id}
                    className="obsidian-card rounded-2xl p-4 relative overflow-hidden"
                  >
                    <div
                      className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full ${
                        allDone ? 'bg-[#30D158]' : style.bar
                      }`}
                    />
                    <div className="pl-2 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-semibold text-white truncate">
                            {ex.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${style.bg} ${style.text} ${style.border}`}
                            >
                              {ex.muscleGroup}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                                allDone
                                  ? 'bg-[#30D158]/15 border-[#30D158]/30 text-[#30D158]'
                                  : 'bg-white/[0.05] border-white/10 text-[#8E8E93]'
                              }`}
                            >
                              {doneCount}/{ex.sets.length} Yapıldı
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void deleteStudentExercise(
                              selectedStudent.profile.uid,
                              selectedDateKey,
                              ex.id
                            )
                          }
                          aria-label="Hareketi Sil"
                          className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-[#FF453A]/15 text-[#8E8E93] hover:text-[#FF453A] flex items-center justify-center transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {ex.note && (
                        <p className="text-[12px] text-[#8E8E93]">{ex.note}</p>
                      )}

                      {/* Koç Hedef Set Düzenleme + Öğrenci Tamamlama Durumu */}
                      <div className="space-y-1.5">
                        {ex.sets.map((s, idx) => {
                          const mins = parseNumeric(s.reps);
                          const kcal = cardio ? estimateCardioCalories(ex.name, mins) : 0;
                          return (
                            <div
                              key={s.id}
                              className={`flex items-center gap-1.5 px-2 py-1.5 rounded-xl border ${
                                s.completed
                                  ? 'bg-[#30D158]/10 border-[#30D158]/25'
                                  : 'bg-[#171823] border-white/[0.06]'
                              }`}
                            >
                              <span className="w-5 text-center text-[12px] font-semibold tabular-nums text-[#8E8E93]">
                                {idx + 1}
                              </span>

                              {cardio ? (
                                <>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={s.reps}
                                    onChange={(e) => {
                                      const nextSets = ex.sets.map((item) =>
                                        item.id === s.id
                                          ? { ...item, reps: e.target.value }
                                          : item
                                      );
                                      void updateStudentExerciseSets(
                                        selectedStudent.profile.uid,
                                        selectedDateKey,
                                        ex.id,
                                        nextSets
                                      );
                                    }}
                                    placeholder="dk"
                                    className="w-16 h-8 rounded-lg bg-[#101119] border border-white/[0.07] text-center text-white font-semibold tabular-nums outline-none"
                                  />
                                  <span className="text-[11px] text-[#FFB340] font-semibold tabular-nums flex-1">
                                    {kcal > 0 ? `🔥 ${kcal} kcal` : 'dk'}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={s.weight}
                                    onChange={(e) => {
                                      const nextSets = ex.sets.map((item) =>
                                        item.id === s.id
                                          ? { ...item, weight: e.target.value }
                                          : item
                                      );
                                      void updateStudentExerciseSets(
                                        selectedStudent.profile.uid,
                                        selectedDateKey,
                                        ex.id,
                                        nextSets
                                      );
                                    }}
                                    placeholder={preferences.weightUnit}
                                    className="w-16 h-8 rounded-lg bg-[#101119] border border-white/[0.07] text-center text-white font-semibold tabular-nums outline-none"
                                  />
                                  <span className="text-[#8E8E93] text-[12px]">×</span>
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    value={s.reps}
                                    onChange={(e) => {
                                      const nextSets = ex.sets.map((item) =>
                                        item.id === s.id
                                          ? { ...item, reps: e.target.value }
                                          : item
                                      );
                                      void updateStudentExerciseSets(
                                        selectedStudent.profile.uid,
                                        selectedDateKey,
                                        ex.id,
                                        nextSets
                                      );
                                    }}
                                    placeholder="Tekrar"
                                    className="w-16 h-8 rounded-lg bg-[#101119] border border-white/[0.07] text-center text-white font-semibold tabular-nums outline-none"
                                  />
                                  <div className="flex-1" />
                                </>
                              )}

                              <span
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold shrink-0 ${
                                  s.completed
                                    ? 'bg-[#30D158]/20 text-[#30D158]'
                                    : 'bg-white/[0.04] text-[#8E8E93]'
                                }`}
                              >
                                {s.completed ? (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Check className="w-3 h-3" /> Yaptı
                                  </span>
                                ) : (
                                  'Bekliyor'
                                )}
                              </span>

                              {ex.sets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextSets = ex.sets.filter(
                                      (item) => item.id !== s.id
                                    );
                                    void updateStudentExerciseSets(
                                      selectedStudent.profile.uid,
                                      selectedDateKey,
                                      ex.id,
                                      nextSets
                                    );
                                  }}
                                  className="w-6 h-6 rounded-md text-[#8E8E93] hover:text-[#FF453A] flex items-center justify-center"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const last = ex.sets[ex.sets.length - 1];
                          const nextSets = [
                            ...ex.sets,
                            {
                              id: createId(),
                              weight: last?.weight || '',
                              reps: last?.reps || '',
                              completed: false,
                            },
                          ];
                          void updateStudentExerciseSets(
                            selectedStudent.profile.uid,
                            selectedDateKey,
                            ex.id,
                            nextSets
                          );
                        }}
                        className="w-full py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-[12px] font-semibold text-[#A78BFA] flex items-center justify-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Set Ekle</span>
                      </button>
                    </div>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => setAssignSheetOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[14px] shadow-[0_8px_24px_rgba(124,92,255,0.35)] active:scale-[0.97] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>Öğrenciye Hareket Yaz</span>
              </button>
            </div>
          )}
        </div>

        {/* Öğrencinin En İyi Hareketleri (PR Özeti) */}
        {catalogEntries.length > 0 && (
          <div className="space-y-2.5">
            <h2 className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium px-1">
              ÖĞRENCİ REKORLARI (PR)
            </h2>
            <div className="space-y-2">
              {catalogEntries.slice(0, 6).map((entry) => (
                <div
                  key={entry.normalizedName}
                  className="obsidian-card-subtle rounded-2xl px-3.5 py-2.5 flex items-center justify-between"
                >
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-white truncate">
                      {entry.name}
                    </div>
                    <div className="text-[11px] text-[#8E8E93]">
                      Son: {formatTurkishShortDate(entry.lastDate)}
                    </div>
                  </div>
                  {entry.maxWeight > 0 && (
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFD60A]/12 border border-[#FFD60A]/25 text-[#FFD60A] text-[12px] font-bold tabular-nums">
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        {formatNumberTR(entry.maxWeight)}{' '}
                        {preferences.weightUnit.toLowerCase()}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Öğrenciye Hareket Yazma Sheet'i */}
        <AddExerciseSheet
          isOpen={assignSheetOpen}
          onClose={() => setAssignSheetOpen(false)}
          catalog={selectedStudent.catalog}
          weightUnit={preferences.weightUnit}
          onSubmit={handleAssignExercise}
        />

        {/* Öğrenciyle Mesajlaşma Sheet'i */}
        {profile && (
          <ChatSheet
            isOpen={chatOpen}
            onClose={() => setChatOpen(false)}
            title={selectedStudent.profile.displayName}
            subtitle={`@${selectedStudent.profile.username} ile mesajlaşma`}
            currentUid={profile.uid}
            messages={studentMessages}
            onSend={(txt) => sendMessageToStudent(selectedStudent.profile.uid, txt)}
          />
        )}
      </div>
    );
  }

  // Ana Öğrenci Listesi (Koç Paneli)
  return (
    <div className="space-y-5 pt-safe">
      <header>
        <h1 className="text-[26px] font-bold tracking-tight text-white leading-tight">
          Öğrenciler
        </h1>
        <p className="text-[12px] text-[#8E8E93] font-medium mt-0.5">
          Program yaz, canlı takip et ve mesajlaş
        </p>
      </header>

      {/* Koç Davet Kodu Kartı */}
      <div className="obsidian-card rounded-[24px] p-4 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,214,10,0.16) 0%, transparent 70%)',
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#FFD60A] font-semibold">
              KOÇ DAVET KODUNUZ
            </div>
            <div className="text-[24px] font-bold tracking-wider tabular-nums text-white mt-0.5">
              {profile?.coachCode || '—'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCode()}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FFD60A]/15 border border-[#FFD60A]/30 text-[#FFD60A] text-[12px] font-semibold active:scale-[0.95] transition-all"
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
        <p className="relative z-10 text-[12px] text-[#8E8E93] mt-2 leading-relaxed">
          Öğrencileriniz üye olurken veya Ayarlar ekranından bu kodu girerek hesabınıza bağlanabilir.
        </p>
      </div>

      {/* Öğrenci Arama */}
      {students.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Öğrenci ara..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#16161C] border border-white/[0.08] text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#7C5CFF]/60 transition-all"
          />
        </div>
      )}

      {/* Öğrenci Kartları veya Boş Ekran */}
      {filteredStudents.length === 0 ? (
        <div className="obsidian-card rounded-[28px] px-6 py-12 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-3xl bg-[#FFD60A]/12 border border-[#FFD60A]/25 flex items-center justify-center mb-4">
            <Users className="w-7 h-7 text-[#FFD60A]" />
          </div>
          <h2 className="text-[17px] font-semibold tracking-tight text-white">
            {students.length === 0
              ? 'Henüz bağlı öğrenci yok'
              : 'Eşleşen öğrenci bulunamadı'}
          </h2>
          <p className="text-[13px] text-[#8E8E93] max-w-[260px] mt-1.5 leading-relaxed">
            {students.length === 0
              ? 'Yukarıdaki koç davet kodunu öğrencilerinizle paylaşın; bağlandıklarında tüm antrenmanları burada görünecek.'
              : 'Arama kelimesini değiştirmeyi deneyin.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredStudents.map((student) => {
            const stats = computeWeeklyStats(student, new Date());
            const initials = student.profile.displayName
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <motion.button
                key={student.profile.uid}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => openStudentDetail(student)}
                className="w-full text-left obsidian-card-subtle hover:bg-[#1C1C24] rounded-[22px] p-4 flex items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C5CFF]/35 to-[#00E599]/20 border border-[#7C5CFF]/35 flex items-center justify-center text-[14px] font-bold text-[#C4B5FD] shrink-0">
                    {initials || 'Ö'}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-white truncate">
                      {student.profile.displayName}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[#8E8E93] mt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Dumbbell className="w-3 h-3 text-[#30D158]" />
                        {stats.activeDays}/7 gün
                      </span>
                      <span>•</span>
                      <span>
                        {stats.lastWorkoutDate
                          ? `Son: ${formatTurkishShortDate(stats.lastWorkoutDate)}`
                          : 'Henüz antrenman yok'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-[13px] font-bold tabular-nums text-white">
                      {stats.totalExercises} hareket
                    </div>
                    <div className="text-[10px] text-[#8E8E93] tabular-nums">
                      {stats.totalSets} set
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#8E8E93]" />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
};
