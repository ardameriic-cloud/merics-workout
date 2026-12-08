import React from 'react';
import { Check, Dumbbell, Flame, Pencil, Ruler, Trophy } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import {
  MUSCLE_GROUP_STYLES,
  type BodyMeasurements,
  type WorkoutExercise,
} from '../types/workout';
import {
  estimateCardioCalories,
  estimateWorkoutCalories,
  isCardioExercise,
  parseNumeric,
} from '../lib/workoutUtils';

interface WorkoutSummarySheetProps {
  isOpen: boolean;
  onClose: () => void;
  dateLabel: string;
  dayTitle?: string;
  userName?: string;
  exercises: WorkoutExercise[];
  measurements?: BodyMeasurements;
  onEditMeasurements: () => void;
}

const MEASUREMENT_LABELS: {
  key: keyof BodyMeasurements;
  label: string;
  unit: string;
}[] = [
  { key: 'weightKg', label: 'Kilo', unit: 'kg' },
  { key: 'bodyFatPct', label: 'Yağ', unit: '%' },
  { key: 'shoulderCm', label: 'Omuz', unit: 'cm' },
  { key: 'chestCm', label: 'Göğüs', unit: 'cm' },
  { key: 'waistCm', label: 'Bel', unit: 'cm' },
  { key: 'armCm', label: 'Kol', unit: 'cm' },
  { key: 'legCm', label: 'Bacak', unit: 'cm' },
];

export const WorkoutSummarySheet: React.FC<WorkoutSummarySheetProps> = ({
  isOpen,
  onClose,
  dateLabel,
  dayTitle,
  userName,
  exercises,
  measurements,
  onEditMeasurements,
}) => {
  const { totalCalories, cardioCalories, strengthCalories } =
    estimateWorkoutCalories(exercises);

  const totalSets = exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
  const completedSets = exercises.reduce(
    (acc, ex) => acc + ex.sets.filter((s) => s.completed).length,
    0
  );

  const filledMeasurements = MEASUREMENT_LABELS.filter(
    (m) => measurements?.[m.key] && measurements[m.key]!.trim() !== ''
  );

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={dayTitle?.trim() || 'İdman Özeti'}
      subtitle={userName ? `${userName} • ${dateLabel}` : dateLabel}
    >
      <div className="space-y-4 pb-6">
        {/* Hero Kalori & İstatistik Kartı */}
        <div className="rounded-3xl bg-gradient-to-br from-[#7C5CFF]/20 via-[#191926] to-[#00E599]/10 border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-2xl bg-[#FF9F0A]/15 border border-[#FF9F0A]/30 flex items-center justify-center text-[#FF9F0A]">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-semibold">
                  TAHMİNİ YAKILAN KALORİ
                </div>
                <div className="text-[24px] font-bold tabular-nums text-white leading-tight">
                  {totalCalories}{' '}
                  <span className="text-[13px] font-semibold text-[#FFB340]">
                    kcal
                  </span>
                </div>
              </div>
            </div>

            <div className="w-10 h-10 rounded-2xl bg-[#00E599]/15 border border-[#00E599]/30 flex items-center justify-center text-[#00E599]">
              <Trophy className="w-5 h-5" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.07]">
            <div>
              <div className="text-[10px] uppercase text-[#8E8E93]">HAREKET</div>
              <div className="text-[16px] font-bold tabular-nums text-white">
                {exercises.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#8E8E93]">SET</div>
              <div className="text-[16px] font-bold tabular-nums text-white">
                {completedSets}/{totalSets}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#8E8E93]">
                KARDİYO / AĞIRLIK
              </div>
              <div className="text-[13px] font-semibold tabular-nums text-white/90 mt-0.5">
                {cardioCalories} / {strengthCalories}
              </div>
            </div>
          </div>
        </div>

        {/* Vücut Ölçüleri Kartı */}
        <div className="obsidian-card-subtle rounded-2xl p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-semibold">
              <Ruler className="w-3.5 h-3.5 text-[#00E599]" />
              <span>VÜCUT ÖLÇÜLERİ</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEditMeasurements();
              }}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#A78BFA] active:scale-95 transition-transform"
            >
              <Pencil className="w-3 h-3" />
              <span>{filledMeasurements.length > 0 ? 'Düzenle' : 'Ölçü Gir'}</span>
            </button>
          </div>

          {filledMeasurements.length === 0 ? (
            <p className="text-[12px] text-[#8E8E93]">
              Bu gün için vücut ölçüsü girilmedi (isteğe bağlı).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {filledMeasurements.map((m) => (
                <div
                  key={m.key}
                  className="px-3 py-1.5 rounded-xl bg-[#171823] border border-white/[0.07] text-[12px] tabular-nums"
                >
                  <span className="text-[#8E8E93] mr-1">{m.label}:</span>
                  <span className="font-semibold text-white">
                    {measurements?.[m.key]} {m.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* İdmanda Yapılan Hareketler */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-semibold px-1">
            <Dumbbell className="w-3.5 h-3.5 text-[#A78BFA]" />
            <span>YAPILAN HAREKETLER</span>
          </div>

          <div className="space-y-2 max-h-[30dvh] overflow-y-auto no-scrollbar">
            {exercises.map((ex) => {
              const style = MUSCLE_GROUP_STYLES[ex.muscleGroup];
              const cardio = isCardioExercise(ex.name, ex.muscleGroup);
              return (
                <div
                  key={ex.id}
                  className="rounded-2xl bg-[#171823] border border-white/[0.06] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-white truncate">
                      {ex.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${style.bg} ${style.text} ${style.border}`}
                    >
                      {ex.muscleGroup}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {ex.sets.map((s, idx) => {
                      const mins = parseNumeric(s.reps);
                      const kcal = cardio ? estimateCardioCalories(ex.name, mins) : 0;
                      return (
                        <span
                          key={s.id}
                          className={`px-2 py-0.5 rounded-lg text-[11px] tabular-nums border ${
                            s.completed
                              ? 'bg-[#30D158]/12 border-[#30D158]/30 text-white'
                              : 'bg-white/[0.03] border-white/[0.06] text-[#8E8E93]'
                          }`}
                        >
                          {idx + 1}.{' '}
                          {cardio
                            ? `${s.reps || '0'} dk${kcal > 0 ? ` • ${kcal} kcal` : ''}`
                            : `${s.weight || '0'} × ${s.reps || '0'}`}
                          {s.completed && (
                            <Check className="w-2.5 h-2.5 inline ml-1 text-[#30D158]" />
                          )}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#00E599] to-[#00C48C] text-[#050709] font-bold text-[15px] active:scale-[0.97] transition-all"
        >
          Kapat
        </button>
      </div>
    </BottomSheet>
  );
};
