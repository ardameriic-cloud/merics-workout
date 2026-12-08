import React, { useEffect, useMemo, useState } from 'react';
import { Check, History, Plus } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_STYLES,
  type ExerciseCatalogEntry,
  type MuscleGroup,
  type WeightUnit,
} from '../types/workout';
import { formatTurkishShortDate } from '../lib/dateUtils';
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

  useEffect(() => {
    if (isOpen) {
      if (editInitial) {
        setName(editInitial.name);
        setMuscleGroup(editInitial.muscleGroup);
      } else {
        setName('');
        setMuscleGroup('Göğüs');
      }
    }
  }, [isOpen, editInitial]);

  const suggestions = useMemo(() => {
    const entries = Object.values(catalog).sort((a, b) => b.updatedAt - a.updatedAt);
    const query = normalizeExerciseName(name);
    if (!query) return entries.slice(0, 6);
    return entries
      .filter((e) => e.normalizedName.includes(query))
      .slice(0, 6);
  }, [catalog, name]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit(trimmed, muscleGroup);
    onClose();
  };

  const handlePickSuggestion = (entry: ExerciseCatalogEntry) => {
    if (editInitial) {
      setName(entry.name);
      setMuscleGroup(entry.muscleGroup);
      return;
    }
    onSubmit(entry.name, entry.muscleGroup);
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={editInitial ? 'Hareketi Düzenle' : 'Hareket Ekle'}
      subtitle={
        editInitial
          ? 'Hareket adını veya kas grubunu güncelleyin.'
          : 'Yaptığınız hareketi yazın veya geçmişten seçin.'
      }
    >
      <form onSubmit={handleSave} className="space-y-5 pb-4">
        {/* Hareket Adı Input */}
        <div>
          <label className="block text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium mb-2">
            Hareket Adı
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn: Incline Dumbbell Press"
            autoFocus
            className="w-full px-4 py-3.5 rounded-2xl bg-[#1C1C24] border border-white/10 text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#0A84FF]/70 focus:border-[#0A84FF]/60 transition-all"
          />
        </div>

        {/* Kas Grubu Yatay Kaydırmalı Çipler */}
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
                      : 'bg-[#1C1C24] text-[#8E8E93] border-white/[0.06] hover:text-white'
                  }`}
                >
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        {/* Akıllı Hafıza Önerileri */}
        {!editInitial && suggestions.length > 0 && (
          <div>
            <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium mb-2">
              <History className="w-3.5 h-3.5 text-[#0A84FF]" />
              <span>Önceki Hareketlerin</span>
            </div>
            <div className="space-y-2 max-h-[210px] overflow-y-auto no-scrollbar">
              {suggestions.map((entry) => {
                const style = MUSCLE_GROUP_STYLES[entry.muscleGroup];
                return (
                  <button
                    key={entry.normalizedName}
                    type="button"
                    onClick={() => handlePickSuggestion(entry)}
                    className="w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-2xl bg-[#1C1C24]/80 hover:bg-[#1C1C24] border border-white/[0.06] text-left active:scale-[0.98] transition-all"
                  >
                    <div className="min-w-0">
                      <div className="text-[14px] font-semibold text-white truncate">
                        {entry.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${style.bg} ${style.text} ${style.border}`}
                        >
                          {entry.muscleGroup}
                        </span>
                        <span className="text-[11px] text-[#8E8E93]">
                          Son: {formatTurkishShortDate(entry.lastDate)}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      {entry.maxWeight > 0 && (
                        <div className="text-[13px] font-semibold tabular-nums text-white/90">
                          {formatNumberTR(entry.maxWeight)} {weightUnit.toLowerCase()}
                        </div>
                      )}
                      <div className="text-[11px] text-[#0A84FF] font-medium mt-0.5">
                        Seç
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Ekle / Kaydet Butonu */}
        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-b from-[#0A84FF] to-[#0070E0] text-white font-semibold text-[15px] shadow-[0_8px_24px_rgba(10,132,255,0.35),inset_0_1px_0_rgba(255,255,255,0.25)] disabled:opacity-40 disabled:shadow-none active:scale-[0.97] transition-all"
        >
          {editInitial ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{editInitial ? 'Değişiklikleri Kaydet' : 'Antrenmana Ekle'}</span>
        </button>
      </form>
    </BottomSheet>
  );
};
