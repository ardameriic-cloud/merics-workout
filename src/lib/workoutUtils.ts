import type { MuscleGroup, WorkoutDay, WorkoutExercise, WorkoutSet } from '../types/workout';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function normalizeExerciseName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/\s+/g, ' ');
}

export function parseNumeric(value: string): number {
  if (!value) return 0;
  const cleaned = value.replace(',', '.').trim();
  const num = parseFloat(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function formatNumberTR(value: number, maxDecimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  return new Intl.NumberFormat('tr-TR', {
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

/** Epley formülü ile tahmini 1RM */
export function estimateOneRM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

/** Belirli bir hareket için en son önceki antrenmandaki setleri bulur (verilen tarihten önceki) */
export function getPreviousPerformance(
  workouts: Record<string, WorkoutDay>,
  normalizedName: string,
  beforeDateKey: string
): { date: string; sets: { weight: string; reps: string }[] } | null {
  const pastDates = Object.keys(workouts)
    .filter((d) => d < beforeDateKey)
    .sort((a, b) => (a > b ? -1 : 1));

  for (const d of pastDates) {
    const day = workouts[d];
    const match = day?.exercises.find((ex) => ex.normalizedName === normalizedName);
    if (match && match.sets.length > 0) {
      const hasAnyValue = match.sets.some(
        (s) => parseNumeric(s.weight) > 0 || parseNumeric(s.reps) > 0
      );
      if (hasAnyValue) {
        return {
          date: d,
          sets: match.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
        };
      }
    }
  }
  return null;
}

/** Mevcut setin önceki performansı geçip geçmediğini kontrol eder */
export function isBeatingPrevious(
  currentSet: WorkoutSet,
  previousSet?: { weight: string; reps: string }
): boolean {
  if (!currentSet.completed || !previousSet) return false;
  const curW = parseNumeric(currentSet.weight);
  const curR = parseNumeric(currentSet.reps);
  const prevW = parseNumeric(previousSet.weight);
  const prevR = parseNumeric(previousSet.reps);

  if (curW <= 0 && curR <= 0) return false;
  if (prevW <= 0 && prevR <= 0) return false;

  if (curW > prevW && curR >= prevR && curR > 0) return true;
  if (curW === prevW && curR > prevR) return true;
  if (curW * curR > prevW * prevR && curW >= prevW) return true;
  return false;
}

const CARDIO_KEYWORDS = [
  'koşu',
  'treadmill',
  'yürüyüş',
  'walk',
  'bisiklet',
  'bike',
  'cycling',
  'eliptik',
  'elliptical',
  'kürek',
  'rowing',
  'merdiven',
  'stairmaster',
  'kardiyo',
  'cardio',
  'burpee',
  'kettlebell',
  'ip atlama',
  'hiit',
  'sprint',
  'yüzme',
  'swim',
];

export function isCardioExercise(name: string, muscleGroup: MuscleGroup): boolean {
  if (muscleGroup === 'Diğer') return true;
  const norm = normalizeExerciseName(name);
  return CARDIO_KEYWORDS.some((kw) => norm.includes(kw));
}

export function estimateCardioCalories(name: string, minutes: number): number {
  if (minutes <= 0) return 0;
  const norm = normalizeExerciseName(name);
  let kcalPerMin = 7.5;

  if (norm.includes('koşu') || norm.includes('treadmill') || norm.includes('sprint')) {
    kcalPerMin = 10.5;
  } else if (norm.includes('burpee') || norm.includes('hiit') || norm.includes('ip atlama')) {
    kcalPerMin = 11;
  } else if (norm.includes('merdiven') || norm.includes('stairmaster')) {
    kcalPerMin = 9.5;
  } else if (norm.includes('kettlebell')) {
    kcalPerMin = 9;
  } else if (norm.includes('kürek') || norm.includes('rowing')) {
    kcalPerMin = 8.5;
  } else if (norm.includes('eliptik') || norm.includes('elliptical')) {
    kcalPerMin = 8;
  } else if (norm.includes('eğimli') || norm.includes('incline')) {
    kcalPerMin = 7;
  } else if (norm.includes('bisiklet') || norm.includes('bike') || norm.includes('cycling')) {
    kcalPerMin = 7.5;
  } else if (norm.includes('yürüyüş') || norm.includes('walk')) {
    kcalPerMin = 4.5;
  }

  return Math.round(minutes * kcalPerMin);
}

/** Bir idmandaki tüm hareketlerden toplam tahmini kalori (kardiyo + ağırlık setleri) */
export function estimateWorkoutCalories(exercises: WorkoutExercise[]): {
  totalCalories: number;
  cardioCalories: number;
  strengthCalories: number;
} {
  let cardioCalories = 0;
  let strengthCalories = 0;

  for (const ex of exercises) {
    const cardio = isCardioExercise(ex.name, ex.muscleGroup);
    if (cardio) {
      for (const s of ex.sets) {
        const mins = parseNumeric(s.reps);
        if (mins > 0) {
          cardioCalories += estimateCardioCalories(ex.name, mins);
        }
      }
    } else {
      for (const s of ex.sets) {
        const w = parseNumeric(s.weight);
        const r = parseNumeric(s.reps);
        if (s.completed || w > 0 || r > 0) {
          strengthCalories += 6;
        }
      }
    }
  }

  return {
    totalCalories: cardioCalories + strengthCalories,
    cardioCalories,
    strengthCalories,
  };
}
