import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowLeft,
  Award,
  ChevronRight,
  LineChart as LineChartIcon,
  Search,
} from 'lucide-react';
import { useWorkoutStore } from '../context/WorkoutContext';
import {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_STYLES,
  type MuscleGroup,
  type WorkoutSet,
} from '../types/workout';
import { formatTurkishFullDate, formatTurkishShortDate } from '../lib/dateUtils';
import {
  estimateOneRM,
  formatNumberTR,
  normalizeExerciseName,
  parseNumeric,
} from '../lib/workoutUtils';

type ChartMetric = 'weight' | 'oneRM' | 'volume';

interface ExerciseSession {
  date: string;
  sets: WorkoutSet[];
  maxWeight: number;
  bestOneRM: number;
  bestSetVolume: number;
  totalVolume: number;
}

interface AggregatedExercise {
  normalizedName: string;
  name: string;
  muscleGroup: MuscleGroup;
  lastDate: string;
  prWeight: number;
  prOneRM: number;
  prSetVolume: number;
  sessions: ExerciseSession[];
}

export const ProgressView: React.FC = () => {
  const { workouts, preferences } = useWorkoutStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroup | 'Tümü'>('Tümü');
  const [selectedNormName, setSelectedNormName] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<ChartMetric>('weight');

  const exercisesList = useMemo<AggregatedExercise[]>(() => {
    const map = new Map<string, AggregatedExercise>();
    const sortedDates = Object.keys(workouts).sort((a, b) => (a < b ? -1 : 1));

    for (const dateKey of sortedDates) {
      const day = workouts[dateKey];
      if (!day) continue;
      for (const ex of day.exercises) {
        const norm = ex.normalizedName;
        let maxW = 0;
        let best1RM = 0;
        let bestSetVol = 0;
        let totalVol = 0;

        for (const s of ex.sets) {
          const w = parseNumeric(s.weight);
          const r = parseNumeric(s.reps);
          if (w > maxW) maxW = w;
          const orm = estimateOneRM(w, r);
          if (orm > best1RM) best1RM = orm;
          const setVol = w * r;
          if (setVol > bestSetVol) bestSetVol = setVol;
          totalVol += setVol;
        }

        const session: ExerciseSession = {
          date: dateKey,
          sets: ex.sets,
          maxWeight: maxW,
          bestOneRM: best1RM,
          bestSetVolume: bestSetVol,
          totalVolume: totalVol,
        };

        const existing = map.get(norm);
        if (!existing) {
          map.set(norm, {
            normalizedName: norm,
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            lastDate: dateKey,
            prWeight: maxW,
            prOneRM: best1RM,
            prSetVolume: bestSetVol,
            sessions: [session],
          });
        } else {
          existing.name = ex.name;
          existing.muscleGroup = ex.muscleGroup;
          existing.lastDate = dateKey;
          existing.prWeight = Math.max(existing.prWeight, maxW);
          existing.prOneRM = Math.max(existing.prOneRM, best1RM);
          existing.prSetVolume = Math.max(existing.prSetVolume, bestSetVol);
          existing.sessions.push(session);
        }
      }
    }

    return Array.from(map.values()).sort((a, b) =>
      a.lastDate > b.lastDate ? -1 : 1
    );
  }, [workouts]);

  const filteredList = useMemo(() => {
    const q = normalizeExerciseName(searchQuery);
    return exercisesList.filter((item) => {
      const matchesMuscle =
        selectedMuscle === 'Tümü' || item.muscleGroup === selectedMuscle;
      const matchesQuery = !q || item.normalizedName.includes(q);
      return matchesMuscle && matchesQuery;
    });
  }, [exercisesList, searchQuery, selectedMuscle]);

  const activeDetail = useMemo(() => {
    if (!selectedNormName) return null;
    return exercisesList.find((e) => e.normalizedName === selectedNormName) ?? null;
  }, [exercisesList, selectedNormName]);

  // Hareket Detay Görünümü
  if (activeDetail) {
    const badge = MUSCLE_GROUP_STYLES[activeDetail.muscleGroup];
    const chartData = activeDetail.sessions
      .filter((s) => s.maxWeight > 0 || s.totalVolume > 0)
      .map((s) => ({
        dateLabel: formatTurkishShortDate(s.date),
        fullDate: formatTurkishFullDate(s.date),
        value:
          chartMetric === 'weight'
            ? Number(s.maxWeight.toFixed(1))
            : chartMetric === 'oneRM'
            ? Number(s.bestOneRM.toFixed(1))
            : Number(s.totalVolume.toFixed(0)),
      }));

    const unitLabel = preferences.weightUnit.toLowerCase();

    return (
      <div className="space-y-5 pt-safe">
        {/* Üst Geri Barı */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedNormName(null)}
            className="w-10 h-10 rounded-full bg-[#1C1C24] border border-white/[0.08] flex items-center justify-center text-white active:scale-[0.94] transition-all shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-[20px] font-bold tracking-tight text-white truncate">
              {activeDetail.name}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 mt-1 rounded-full text-[11px] font-medium border ${badge.bg} ${badge.text} ${badge.border}`}
            >
              {activeDetail.muscleGroup}
            </span>
          </div>
        </div>

        {/* 3'lü Bento PR Kartları */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              EN YÜKSEK
            </div>
            <div className="text-[18px] font-bold tabular-nums tracking-tight text-[#FFD60A] mt-1">
              {formatNumberTR(activeDetail.prWeight)}
              <span className="text-[11px] font-medium text-[#8E8E93] ml-0.5">
                {unitLabel}
              </span>
            </div>
          </div>

          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              TAHMİNİ 1RM
            </div>
            <div className="text-[18px] font-bold tabular-nums tracking-tight text-white mt-1">
              {formatNumberTR(activeDetail.prOneRM)}
              <span className="text-[11px] font-medium text-[#8E8E93] ml-0.5">
                {unitLabel}
              </span>
            </div>
          </div>

          <div className="obsidian-card-subtle rounded-2xl px-3 py-3">
            <div className="text-[10px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium">
              EN İYİ SET
            </div>
            <div className="text-[18px] font-bold tabular-nums tracking-tight text-[#30D158] mt-1">
              {formatNumberTR(activeDetail.prSetVolume, 0)}
              <span className="text-[11px] font-medium text-[#8E8E93] ml-0.5">
                {unitLabel}
              </span>
            </div>
          </div>
        </div>

        {/* Grafik Kartı */}
        <div className="obsidian-card rounded-[24px] p-4">
          {/* iOS Segmented Control */}
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-[#1C1C24] border border-white/[0.06] mb-4">
            {(
              [
                { id: 'weight', label: 'Ağırlık' },
                { id: 'oneRM', label: '1RM' },
                { id: 'volume', label: 'Hacim' },
              ] as { id: ChartMetric; label: string }[]
            ).map((seg) => {
              const active = chartMetric === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={() => setChartMetric(seg.id)}
                  className={`relative py-1.5 rounded-xl text-[12px] font-semibold transition-colors ${
                    active ? 'text-white' : 'text-[#8E8E93]'
                  }`}
                >
                  {active && (
                    <motion.div
                      layoutId="chart-metric-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-[#2C2C36] shadow-sm border border-white/10"
                    />
                  )}
                  <span className="relative z-10">{seg.label}</span>
                </button>
              );
            })}
          </div>

          {chartData.length === 0 ? (
            <div className="h-[190px] flex items-center justify-center text-[13px] text-[#8E8E93]">
              Grafik için henüz ağırlık verisi girilmedi.
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="electricBlueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7C5CFF" stopOpacity={0.42} />
                      <stop offset="100%" stopColor="#00E599" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    vertical={false}
                    stroke="rgba(255,255,255,0.05)"
                    strokeDasharray="4 4"
                  />
                  <XAxis
                    dataKey="dateLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8E8E93', fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#8E8E93', fontSize: 11 }}
                    domain={['auto', 'auto']}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as {
                        fullDate: string;
                        value: number;
                      };
                      return (
                        <div className="px-3 py-2 rounded-2xl backdrop-blur-xl bg-[#16161C]/90 border border-white/15 shadow-xl">
                          <div className="text-[10px] uppercase tracking-[0.06em] text-[#8E8E93]">
                            {pt.fullDate}
                          </div>
                          <div className="text-[15px] font-bold tabular-nums text-white mt-0.5">
                            {formatNumberTR(pt.value)} {unitLabel}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#7C5CFF"
                    strokeWidth={2.5}
                    fill="url(#electricBlueGrad)"
                    activeDot={{
                      r: 5,
                      fill: '#00E599',
                      stroke: '#ffffff',
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Kronolojik Set-Set Geçmiş Dökümü */}
        <div>
          <h2 className="text-[11px] uppercase tracking-[0.08em] text-[#8E8E93] font-medium px-1 mb-2.5">
            ANTREMAN GEÇMİŞİ
          </h2>
          <div className="space-y-2.5">
            {[...activeDetail.sessions].reverse().map((session) => (
              <div
                key={session.date}
                className="obsidian-card-subtle rounded-2xl p-3.5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[13px] font-semibold text-white">
                    {formatTurkishFullDate(session.date)}
                  </span>
                  {session.maxWeight > 0 && (
                    <span className="text-[11px] font-medium tabular-nums text-[#8E8E93]">
                      Maks: {formatNumberTR(session.maxWeight)} {unitLabel}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {session.sets.map((s, idx) => (
                    <div
                      key={s.id}
                      className={`px-2.5 py-1 rounded-xl text-[12px] tabular-nums border ${
                        s.completed
                          ? 'bg-[#30D158]/10 border-[#30D158]/25 text-white'
                          : 'bg-[#1C1C24] border-white/[0.06] text-white/80'
                      }`}
                    >
                      <span className="text-[#8E8E93] mr-1">{idx + 1}.</span>
                      {s.weight || '0'} × {s.reps || '0'}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Ana İlerleme Listesi
  return (
    <div className="space-y-5 pt-safe">
      <header>
        <h1 className="text-[26px] font-bold tracking-tight text-white leading-tight">
          İlerleme
        </h1>
        <p className="text-[12px] text-[#8E8E93] font-medium mt-0.5">
          Hareket bazlı PR, 1RM ve hacim grafikleri
        </p>
      </header>

      {/* Arama Çubuğu */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Hareket ara..."
          className="w-full pl-10 pr-4 py-3 rounded-2xl bg-[#16161C] border border-white/[0.08] text-white placeholder-[#8E8E93]/60 outline-none focus:ring-1 focus:ring-[#0A84FF]/60 transition-all"
        />
      </div>

      {/* Yatay Kaydırmalı Kas Grubu Filtre Çipleri */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {(['Tümü', ...MUSCLE_GROUPS] as const).map((grp) => {
          const active = selectedMuscle === grp;
          return (
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedMuscle(grp)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-medium border transition-all active:scale-[0.95] ${
                active
                  ? 'bg-[#7C5CFF] text-white border-[#7C5CFF] shadow-[0_4px_14px_rgba(124,92,255,0.4)]'
                  : 'bg-[#16161C] text-[#8E8E93] border-white/[0.07] hover:text-white'
              }`}
            >
              {grp}
            </button>
          );
        })}
      </div>

      {/* Hareket Listesi veya Boş Ekran */}
      {filteredList.length === 0 ? (
        <div className="obsidian-card rounded-[28px] px-6 py-12 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-3xl bg-[#0A84FF]/12 border border-[#0A84FF]/25 flex items-center justify-center mb-4">
            <LineChartIcon className="w-7 h-7 text-[#0A84FF]" />
          </div>
          <h2 className="text-[17px] font-semibold tracking-tight text-white">
            {exercisesList.length === 0
              ? 'Henüz kayıtlı hareket yok'
              : 'Eşleşen hareket bulunamadı'}
          </h2>
          <p className="text-[13px] text-[#8E8E93] max-w-[260px] mt-1.5 leading-relaxed">
            {exercisesList.length === 0
              ? 'Haftalık sekmesinden antrenman ekledikçe gelişim grafiklerin burada otomatik oluşacak.'
              : 'Arama kelimesini veya kas grubu filtresini değiştirmeyi deneyin.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredList.map((item) => {
            const badge = MUSCLE_GROUP_STYLES[item.muscleGroup];
            return (
              <button
                key={item.normalizedName}
                type="button"
                onClick={() => setSelectedNormName(item.normalizedName)}
                className="w-full text-left obsidian-card-subtle hover:bg-[#1C1C24] rounded-2xl p-4 flex items-center justify-between gap-3 active:scale-[0.98] transition-all"
              >
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-white truncate">
                    {item.name}
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${badge.bg} ${badge.text} ${badge.border}`}
                    >
                      {item.muscleGroup}
                    </span>
                    <span className="text-[11px] text-[#8E8E93]">
                      Son: {formatTurkishShortDate(item.lastDate)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {item.prWeight > 0 && (
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFD60A]/12 border border-[#FFD60A]/25 text-[#FFD60A] text-[12px] font-bold tabular-nums">
                      <Award className="w-3.5 h-3.5" />
                      <span>
                        {formatNumberTR(item.prWeight)}{' '}
                        {preferences.weightUnit.toLowerCase()}
                      </span>
                    </div>
                  )}
                  <ChevronRight className="w-4 h-4 text-[#8E8E93]" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
