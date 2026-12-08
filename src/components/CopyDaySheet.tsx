import React, { useMemo } from 'react';
import { Calendar, Copy } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { MUSCLE_GROUP_STYLES, type WorkoutDay } from '../types/workout';
import { formatTurkishFullDate } from '../lib/dateUtils';

interface CopyDaySheetProps {
  isOpen: boolean;
  onClose: () => void;
  workouts: Record<string, WorkoutDay>;
  currentDateKey: string;
  onCopyDay: (sourceDateKey: string) => void;
}

export const CopyDaySheet: React.FC<CopyDaySheetProps> = ({
  isOpen,
  onClose,
  workouts,
  currentDateKey,
  onCopyDay,
}) => {
  const pastDays = useMemo(() => {
    return Object.values(workouts)
      .filter((d) => d.date !== currentDateKey && d.exercises.length > 0)
      .sort((a, b) => (a.date > b.date ? -1 : 1))
      .slice(0, 20);
  }, [workouts, currentDateKey]);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Geçmiş Günden Kopyala"
      subtitle="Hareket listesi boş setlerle bugüne aktarılır; önceki değerler referans olarak görünür."
    >
      <div className="space-y-2.5 pb-4">
        {pastDays.length === 0 ? (
          <div className="text-center py-8 text-[14px] text-[#8E8E93]">
            Henüz kopyalanabilecek geçmiş bir antrenman günü yok.
          </div>
        ) : (
          pastDays.map((day) => {
            const uniqueGroups = Array.from(
              new Set(day.exercises.map((e) => e.muscleGroup))
            ).slice(0, 3);

            return (
              <button
                key={day.date}
                type="button"
                onClick={() => {
                  onCopyDay(day.date);
                  onClose();
                }}
                className="w-full text-left p-4 rounded-2xl bg-[#1C1C24]/85 hover:bg-[#1C1C24] border border-white/[0.07] active:scale-[0.98] transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[12px] text-[#8E8E93]">
                      <Calendar className="w-3.5 h-3.5 text-[#0A84FF]" />
                      <span>{formatTurkishFullDate(day.date)}</span>
                    </div>
                    <div className="text-[15px] font-semibold text-white mt-1 truncate">
                      {day.title?.trim() || `${day.exercises.length} Hareket`}
                    </div>
                    <div className="text-[12px] text-[#8E8E93] mt-1 truncate">
                      {day.exercises.map((e) => e.name).join(' · ')}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {uniqueGroups.map((grp) => {
                        const style = MUSCLE_GROUP_STYLES[grp];
                        return (
                          <span
                            key={grp}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${style.bg} ${style.text} ${style.border}`}
                          >
                            {grp}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <div className="w-9 h-9 rounded-full bg-[#0A84FF]/15 border border-[#0A84FF]/30 flex items-center justify-center text-[#0A84FF] shrink-0">
                    <Copy className="w-4 h-4" />
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </BottomSheet>
  );
};
