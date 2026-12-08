import React, { useEffect, useMemo, useState } from 'react';
import { Check, History, Plus, Search } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_STYLES,
  type ExerciseCatalogEntry,
  type MuscleGroup,
  type WeightUnit,
} from '../types/workout';
import { formatTurkishShortDate } from '../lib/dateUtils';
import { EXERCISE_LIBRARY } from '../lib/exerciseLibrary';
import { formatNumberTR, normalizeExerciseName } from '../lib/workoutUtils';

interface AddExerciseSheetProps {
  isOpen: boolean;
  onClose: () => void;
  catalog: Record<string, ExerciseCatalogEntry>;
  weightUnit: WeightUnit;
  onSubmit: (name: string, muscleGroup: MuscleGroup) => void;
  editInitial?: { name: string; muscleGroup: MuscleGroup } | null;
}

export const AddExerciseSheet: React.FC<AddExerciseSheetProps> = ({
  isOpen,
  onClose,
  catalog,
  weightUnit,
  onSubmit,
  editInitial = null,
}) => {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('Göğüs');
  const [filterGroup, setFilterGroup] = useState<MuscleGroup | 'Tümü'>('Tümü');

  useEffect(() => {
    if (isOpen) {
      if (editInitial) {
        setName(editInitial.name);
        setMuscleGroup(editInitial.muscleGroup);
      } else {
        setName('');
        setMuscleGroup('Göğüs');
        setFilterGroup('Tümü');
      }
    }
  }, [isOpen, editInitial]);

  // Kullanıcının geçmiş hareketleri + kütüphane birleşimi
  const combinedExercises = useMemo(() => {
    const query = normalizeExerciseName(name);
    const seen = new Set<string>();
    const results: {
      name: string;
      normalizedName: string;
      muscleGroup: MuscleGroup;
      lastDate?: string;
      maxWeight?: number;
      fromHistory: boolean;
    }[] = [];

    // Önce kullanıcının kendi geçmiş hareketleri
    const historyEntries = Object.values(catalog).sort(
      (a, b) => b.updatedAt - a.updatedAt
    );
    for (const entry of historyEntries) {
      if (seen.has(entry.normalizedName)) continue;
      seen.add(entry.normalizedName);
      results.push({
        name: entry.name,
        normalizedName: entry.normalizedName,
        muscleGroup: entry.muscleGroup,
        lastDate: entry.lastDate,
        maxWeight: entry.maxWeight,
        fromHistory: true,
      });
    }

    // Ardından hazır hareket kütüphanesi
    for (const lib of EXERCISE_LIBRARY) {
      const norm = normalizeExerciseName(lib.name);
      if (seen.has(norm)) continue;
      seen.add(norm);
      results.push({
        name: lib.name,
        normalizedName: norm,
        muscleGroup: lib.muscleGroup,
        fromHistory: false,
      });
    }

    return results.filter((item) => {
      const matchesGroup =
        filterGroup === 'Tümü' || item.muscleGroup === filterGroup;
      const matchesQuery = !query || item.normalizedName.includes(query);
      return matchesGroup && matchesQuery;
    });
  }, [catalog, name, filterGroup]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const chosenGroup =
      !editInitial && filterGroup !== 'Tümü' ? filterGroup : muscleGroup;
    onSubmit(trimmed, chosenGroup);
    onClose();
  };

  const handlePickExercise = (exName: string, exGroup: MuscleGroup) => {
    if (editInitial) {
      setName(exName);
      setMuscleGroup(exGroup);
      return;
    }
    onSubmit(exName, exGroup);
    onClose();
  };

  // Düzenleme modu
  if (editInitial) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onClose={onClose}
        title="Hareketi Düzenle"
        subtitle="Hareket adını veya kas grubunu güncelleyin."
      >
        <form onSubmit={handleSave} className="space-y-5 pb-6">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium mb-2">
              Hareket Adı
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hareket adı"
              autoFocus
              className="w-full px-4 py-3.5 rounded-2xl bg-[#171823] border border-white/10 text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium mb-2">
              Kas Grubu
            </label>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
              {MUSCLE_GROUPS.map((group) => {
                const selected = muscleGroup === group;
                const style = MUSCLE_GROUP_STYLES[group];
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setMuscleGroup(group)}
                    className={`shrink-0 px-3.5 py-2 rounded-full text-[13px] font-medium border transition-all active:scale-[0.95] ${
                      selected
                        ? `${style.bg} ${style.text} ${style.border} ring-1 ring-white/20`
                        : 'bg-[#171823] text-[#8E8E93] border-white/[0.06] hover:text-white'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#7C5CFF] to-[#5B3DF5] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(124,92,255,0.4)] disabled:opacity-40 active:scale-[0.97] transition-all"
          >
            <Check className="w-4 h-4" />
            <span>Değişiklikleri Kaydet</span>
          </button>
        </form>
      </BottomSheet>
    );
  }

  // Ekleme modu: Tüm hareketler listesi + arama + özel hareket
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Hareket Ekle"
      subtitle="Listeden seç veya kendi hareketini yaz."
    >
      <form onSubmit={handleSave} className="space-y-4 pb-6">
        {/* Arama / Özel Hareket Yazma */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Hareket ara veya özel ad yaz..."
            className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-[#171823] border border-white/10 text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#7C5CFF]/70 transition-all"
          />
        </div>

        {/* Kas Grubu Filtre Çipleri */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
          {(['Tümü', ...MUSCLE_GROUPS] as const).map((group) => {
            const selected = filterGroup === group;
            const style = group === 'Tümü' ? null : MUSCLE_GROUP_STYLES[group];
            return (
              <button
                key={group}
                type="button"
                onClick={() => setFilterGroup(group)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-medium border transition-all active:scale-[0.95] ${
                  selected
                    ? style
                      ? `${style.bg} ${style.text} ${style.border} ring-1 ring-white/20`
                      : 'bg-[#7C5CFF] text-white border-[#7C5CFF]'
                    : 'bg-[#171823] text-[#8E8E93] border-white/[0.06] hover:text-white'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        {/* Özel Hareket Ekle Butonu (Kullanıcı bir şey yazdıysa hızlı ekleme) */}
        {name.trim().length > 0 && (
          <button
            type="submit"
            className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-[#7C5CFF]/15 border border-[#7C5CFF]/35 text-white active:scale-[0.98] transition-all"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Plus className="w-4 h-4 text-[#A78BFA] shrink-0" />
              <span className="text-[14px] font-semibold truncate">
                &ldquo;{name.trim()}&rdquo; olarak ekle
              </span>
            </div>
            <span className="text-[11px] font-medium text-[#C4B5FD] shrink-0 ml-2">
              {filterGroup !== 'Tümü' ? filterGroup : muscleGroup}
            </span>
          </button>
        )}

        {/* Hareket Listesi */}
        <div className="space-y-2 max-h-[42dvh] overflow-y-auto no-scrollbar pr-0.5">
          {combinedExercises.map((item) => {
            const style = MUSCLE_GROUP_STYLES[item.muscleGroup];
            return (
              <button
                key={item.normalizedName}
                type="button"
                onClick={() => handlePickExercise(item.name, item.muscleGroup)}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-[#171823]/90 hover:bg-[#1E1F2D] border border-white/[0.06] text-left active:scale-[0.98] transition-all"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {item.fromHistory && (
                      <History className="w-3.5 h-3.5 text-[#00E599] shrink-0" />
                    )}
                    <span className="text-[14px] font-semibold text-white truncate">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${style.bg} ${style.text} ${style.border}`}
                    >
                      {item.muscleGroup}
                    </span>
                    {item.lastDate && (
                      <span className="text-[11px] text-[#8E8E93]">
                        Son: {formatTurkishShortDate(item.lastDate)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-right shrink-0 flex items-center gap-2">
                  {item.maxWeight && item.maxWeight > 0 ? (
                    <span className="text-[12px] font-semibold tabular-nums text-white/85">
                      {formatNumberTR(item.maxWeight)} {weightUnit.toLowerCase()}
                    </span>
                  ) : null}
                  <div className="w-7 h-7 rounded-full bg-[#7C5CFF]/15 border border-[#7C5CFF]/30 flex items-center justify-center text-[#A78BFA]">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </form>
    </BottomSheet>
  );
};
