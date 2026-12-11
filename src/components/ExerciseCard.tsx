import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Flame,
  MoreHorizontal,
  Pencil,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import {
  MUSCLE_GROUP_STYLES,
  type WeightUnit,
  type WorkoutExercise,
  type WorkoutSet,
} from '../types/workout';
import {
  estimateCardioCalories,
  isBeatingPrevious,
  isCardioExercise,
  parseNumeric,
} from '../lib/workoutUtils';
import { BottomSheet } from './BottomSheet';

interface ExerciseCardProps {
  exercise: WorkoutExercise;
  index: number;
  totalCount: number;
  weightUnit: WeightUnit;
  previousSets: { weight: string; reps: string }[] | null;
  onUpdateSet: (setId: string, updates: Partial<WorkoutSet>) => void;
  onAddSet: () => void;
  onDeleteSet: (setId: string) => void;
  onUpdateNote: (note: string) => void;
  onEdit: () => void;
  onMove: (direction: 'up' | 'down') => void;
  onDelete: () => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  index,
  totalCount,
  weightUnit,
  previousSets,
  onUpdateSet,
  onAddSet,
  onDeleteSet,
  onUpdateNote,
  onEdit,
  onMove,
  onDelete,
}) => {
  const [showNote, setShowNote] = useState<boolean>(Boolean(exercise.note));
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState<boolean>(false);

  const badgeStyle = MUSCLE_GROUP_STYLES[exercise.muscleGroup];
  const isCardio = isCardioExercise(exercise.name, exercise.muscleGroup);
  const totalSetsCount = exercise.sets.length;
  const completedSetsCount = exercise.sets.filter((s) => s.completed).length;
  const completionPct =
    totalSetsCount > 0 ? Math.round((completedSetsCount / totalSetsCount) * 100) : 0;
  const allDone = totalSetsCount > 0 && completedSetsCount === totalSetsCount;

  const handleToggleCheck = (set: WorkoutSet) => {
    const nextCompleted = !set.completed;
    onUpdateSet(set.id, { completed: nextCompleted });
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="obsidian-card rounded-[24px] p-4 relative overflow-hidden"
      >
        {/* Sol Kenar Kas Grubu Neon Vurgu Çubuğu */}
        <div
          className={`absolute left-0 top-4 bottom-4 w-1 rounded-r-full transition-opacity ${
            allDone ? 'bg-[#30D158]' : badgeStyle.bar
          }`}
        />

        {/* Üst İnce İlerleme Çizgisi */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-white/[0.04]">
          <motion.div
            initial={false}
            animate={{ width: `${completionPct}%` }}
            transition={{ type: 'spring', stiffness: 280, damping: 30 }}
            className={`h-full ${
              allDone
                ? 'bg-gradient-to-r from-[#00E599] to-[#38BDF8]'
                : 'bg-gradient-to-r from-[#7C5CFF] to-[#00E599]'
            }`}
          />
        </div>

        <div className="pl-1.5">
        {/* Kart Başlığı */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="text-[16px] font-semibold tracking-tight text-white leading-snug break-words">
              {exercise.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badgeStyle.bg} ${badgeStyle.text} ${badgeStyle.border}`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${badgeStyle.dot}`} />
                {exercise.muscleGroup}
              </span>
              {exercise.assignedByCoach && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#7C5CFF]/15 border border-[#7C5CFF]/30 text-[#C4B5FD] text-[10px] font-semibold">
                  Antrenör Programı
                </span>
              )}
              {allDone && (
                <motion.span
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#30D158]/15 border border-[#30D158]/30 text-[#30D158] text-[10px] font-semibold"
                >
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                  Tamamlandı
                </motion.span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowNote((prev) => !prev)}
              aria-label="Not ekle veya gizle"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-[0.94] ${
                showNote || exercise.note
                  ? 'bg-[#0A84FF]/15 text-[#409CFF] border border-[#0A84FF]/30'
                  : 'bg-white/[0.05] text-[#8E8E93] hover:text-white'
              }`}
            >
              <StickyNote className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Hareket seçenekleri"
              className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-center text-[#8E8E93] hover:text-white active:scale-[0.94] transition-all"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Açılır / Kapanır Tek Satırlık Not */}
        <AnimatePresence initial={false}>
          {showNote && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="overflow-hidden"
            >
              <input
                type="text"
                value={exercise.note ?? ''}
                onChange={(e) => onUpdateNote(e.target.value)}
                placeholder="Not ekle (örn: Koltuk 4. delik, yavaş negatif)"
                className="w-full mt-3 px-3 py-2 rounded-xl bg-[#1C1C24]/90 border border-white/[0.06] text-white/90 placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#0A84FF]/60 transition-all"
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Set Tablosu Başlıkları */}
        <div
          className={`grid ${
            isCardio
              ? 'grid-cols-[28px_64px_1fr_82px_38px]'
              : 'grid-cols-[28px_1fr_70px_64px_38px]'
          } gap-1.5 items-center mt-4 mb-1.5 px-1`}
        >
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] text-center font-medium">
            SET
          </span>
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] text-center font-medium">
            ÖNCEKİ
          </span>
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] text-center font-medium">
            {isCardio ? 'DAKİKA' : weightUnit}
          </span>
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] text-center font-medium">
            {isCardio ? 'KALORİ' : 'TEKRAR'}
          </span>
          <span className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] text-center font-medium">
            ✓
          </span>
        </div>

        {/* Set Satırları */}
        <div className="space-y-1.5">
          {exercise.sets.map((set, setIdx) => {
            const prevSet = previousSets?.[setIdx];
            const prevText = isCardio
              ? prevSet?.reps
                ? `${prevSet.reps} dk`
                : '—'
              : prevSet && (prevSet.weight || prevSet.reps)
              ? `${prevSet.weight || '0'} × ${prevSet.reps || '0'}`
              : '—';
            const isPR = !isCardio && isBeatingPrevious(set, prevSet);
            const cardioMinutes = parseNumeric(set.reps);
            const cardioCalories = isCardio
              ? estimateCardioCalories(exercise.name, cardioMinutes)
              : 0;

            return (
              <motion.div
                key={set.id}
                layout
                className={`grid ${
                  isCardio
                    ? 'grid-cols-[28px_64px_1fr_82px_38px]'
                    : 'grid-cols-[28px_1fr_70px_64px_38px]'
                } gap-1.5 items-center px-1 py-1.5 rounded-2xl transition-colors duration-200 ${
                  set.completed ? 'bg-[#30D158]/10' : 'bg-transparent'
                }`}
              >
                {/* Set Numarası veya Silme */}
                <div className="flex items-center justify-center">
                  {exercise.sets.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onDeleteSet(set.id)}
                      title="Seti Sil"
                      className="group w-7 h-7 rounded-lg flex items-center justify-center text-[13px] font-semibold tabular-nums text-[#8E8E93] hover:bg-[#FF453A]/15 hover:text-[#FF453A] active:scale-90 transition-all"
                    >
                      <span className="group-hover:hidden">{setIdx + 1}</span>
                      <Trash2 className="w-3.5 h-3.5 hidden group-hover:block" />
                    </button>
                  ) : (
                    <span className="text-[13px] font-semibold tabular-nums text-[#8E8E93]">
                      {setIdx + 1}
                    </span>
                  )}
                </div>

                {/* Önceki Performans + PR Rozeti */}
                <div className="flex items-center justify-center gap-1 min-w-0">
                  <span className="text-[12px] tabular-nums text-[#8E8E93] truncate">
                    {prevText}
                  </span>
                  {isPR && (
                    <motion.span
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="px-1.5 py-0.5 rounded-full bg-[#FFD60A]/15 border border-[#FFD60A]/35 text-[#FFD60A] text-[9px] font-bold tracking-wide shrink-0"
                    >
                      ↑ PR
                    </motion.span>
                  )}
                </div>

                {isCardio ? (
                  <>
                    {/* Kardiyo Dakika Input */}
                    <input
                      type="text"
                      inputMode="decimal"
                      value={set.reps}
                      onChange={(e) => onUpdateSet(set.id, { reps: e.target.value })}
                      placeholder={prevSet?.reps || '0'}
                      aria-label={`${setIdx + 1}. set dakika`}
                      className={`w-full h-9 rounded-xl text-center font-semibold tabular-nums outline-none transition-all ${
                        set.completed
                          ? 'bg-[#30D158]/15 text-white border border-[#30D158]/25'
                          : 'bg-[#1C1C24] text-white border border-white/[0.06] focus:ring-1 focus:ring-[#7C5CFF]/60'
                      } placeholder-[#8E8E93]/45`}
                    />

                    {/* Yaktığı Kalori Gösterimi */}
                    <div className="h-9 rounded-xl bg-[#FF9F0A]/10 border border-[#FF9F0A]/25 flex items-center justify-center gap-1 px-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#FF9F0A] shrink-0" />
                      <span className="text-[12px] font-bold tabular-nums text-[#FFB340] truncate">
                        {cardioCalories > 0 ? `${cardioCalories}` : '—'}
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Ağırlık Input */}
                    <input
                      type="text"
                      inputMode="decimal"
                      value={set.weight}
                      onChange={(e) => onUpdateSet(set.id, { weight: e.target.value })}
                      placeholder={prevSet?.weight || '0'}
                      aria-label={`${setIdx + 1}. set ağırlık`}
                      className={`w-full h-9 rounded-xl text-center font-semibold tabular-nums outline-none transition-all ${
                        set.completed
                          ? 'bg-[#30D158]/15 text-white border border-[#30D158]/25'
                          : 'bg-[#1C1C24] text-white border border-white/[0.06] focus:ring-1 focus:ring-[#0A84FF]/60'
                      } placeholder-[#8E8E93]/45`}
                    />

                    {/* Tekrar Input */}
                    <input
                      type="text"
                      inputMode="numeric"
                      value={set.reps}
                      onChange={(e) => onUpdateSet(set.id, { reps: e.target.value })}
                      placeholder={prevSet?.reps || '0'}
                      aria-label={`${setIdx + 1}. set tekrar`}
                      className={`w-full h-9 rounded-xl text-center font-semibold tabular-nums outline-none transition-all ${
                        set.completed
                          ? 'bg-[#30D158]/15 text-white border border-[#30D158]/25'
                          : 'bg-[#1C1C24] text-white border border-white/[0.06] focus:ring-1 focus:ring-[#0A84FF]/60'
                      } placeholder-[#8E8E93]/45`}
                    />
                  </>
                )}

                {/* Tamamlandı Tik Butonu */}
                <div className="flex items-center justify-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.85 }}
                    onClick={() => handleToggleCheck(set)}
                    aria-label={`${setIdx + 1}. seti tamamla`}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-colors ${
                      set.completed
                        ? 'bg-[#30D158] border-[#30D158] text-[#050507] shadow-[0_4px_14px_rgba(48,209,88,0.4)]'
                        : 'bg-[#1C1C24] border-white/[0.08] text-[#8E8E93] hover:text-white'
                    }`}
                  >
                    <motion.div
                      initial={false}
                      animate={{ scale: set.completed ? 1 : 0.8 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                    >
                      <Check className="w-4 h-4 stroke-[2.6]" />
                    </motion.div>
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* + Set Ekle Butonu */}
        <button
          type="button"
          onClick={onAddSet}
          className="w-full mt-3 py-2.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[#A78BFA] active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Set Ekle</span>
        </button>
        </div>
      </motion.div>

      {/* Hareket Aksiyon Menüsü (iOS Bottom Sheet) */}
      <BottomSheet
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={exercise.name}
        subtitle={exercise.muscleGroup}
      >
        <div className="space-y-2 pb-4">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onEdit();
            }}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#1C1C24] text-white font-medium text-[15px] active:scale-[0.98] transition-all"
          >
            <Pencil className="w-4 h-4 text-[#0A84FF]" />
            <span>Hareketi Düzenle</span>
          </button>

          {index > 0 && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onMove('up');
              }}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#1C1C24] text-white font-medium text-[15px] active:scale-[0.98] transition-all"
            >
              <ArrowUp className="w-4 h-4 text-[#8E8E93]" />
              <span>Yukarı Taşı</span>
            </button>
          )}

          {index < totalCount - 1 && (
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onMove('down');
              }}
              className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#1C1C24] text-white font-medium text-[15px] active:scale-[0.98] transition-all"
            >
              <ArrowDown className="w-4 h-4 text-[#8E8E93]" />
              <span>Aşağı Taşı</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setConfirmDeleteOpen(true);
            }}
            className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-[#FF453A]/12 border border-[#FF453A]/20 text-[#FF453A] font-semibold text-[15px] active:scale-[0.98] transition-all"
          >
            <Trash2 className="w-4 h-4" />
            <span>Hareketi Sil</span>
          </button>
        </div>
      </BottomSheet>

      {/* Silme Onay Sheet'i */}
      <BottomSheet
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title="Hareketi Sil"
        subtitle={`"${exercise.name}" ve içindeki tüm setler bu günden kaldırılacak.`}
      >
        <div className="space-y-2.5 pb-4">
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteOpen(false);
              onDelete();
            }}
            className="w-full py-3.5 rounded-2xl bg-[#FF453A] text-white font-semibold text-[15px] active:scale-[0.97] transition-all"
          >
            Evet, Sil
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(false)}
            className="w-full py-3.5 rounded-2xl bg-[#1C1C24] text-white/90 font-medium text-[15px] active:scale-[0.97] transition-all"
          >
            Vazgeç
          </button>
        </div>
      </BottomSheet>
    </>
  );
};
