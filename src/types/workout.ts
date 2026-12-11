export type MuscleGroup =
  | 'Göğüs'
  | 'Sırt'
  | 'Omuz'
  | 'Bacak'
  | 'Biceps'
  | 'Triceps'
  | 'Karın'
  | 'Diğer';

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'Göğüs',
  'Sırt',
  'Omuz',
  'Bacak',
  'Biceps',
  'Triceps',
  'Karın',
  'Diğer',
];

export const MUSCLE_GROUP_STYLES: Record<
  MuscleGroup,
  { bg: string; text: string; border: string; dot: string; bar: string }
> = {
  Göğüs: {
    bg: 'bg-[#FF375F]/12',
    text: 'text-[#FF6482]',
    border: 'border-[#FF375F]/25',
    dot: 'bg-[#FF6482]',
    bar: 'bg-[#FF375F]',
  },
  Sırt: {
    bg: 'bg-[#0A84FF]/12',
    text: 'text-[#409CFF]',
    border: 'border-[#0A84FF]/25',
    dot: 'bg-[#409CFF]',
    bar: 'bg-[#0A84FF]',
  },
  Omuz: {
    bg: 'bg-[#BF5AF2]/12',
    text: 'text-[#DA8FFF]',
    border: 'border-[#BF5AF2]/25',
    dot: 'bg-[#DA8FFF]',
    bar: 'bg-[#BF5AF2]',
  },
  Bacak: {
    bg: 'bg-[#30D158]/12',
    text: 'text-[#4CD964]',
    border: 'border-[#30D158]/25',
    dot: 'bg-[#4CD964]',
    bar: 'bg-[#30D158]',
  },
  Biceps: {
    bg: 'bg-[#FF9F0A]/12',
    text: 'text-[#FFB340]',
    border: 'border-[#FF9F0A]/25',
    dot: 'bg-[#FFB340]',
    bar: 'bg-[#FF9F0A]',
  },
  Triceps: {
    bg: 'bg-[#64D2FF]/12',
    text: 'text-[#70D7FF]',
    border: 'border-[#64D2FF]/25',
    dot: 'bg-[#70D7FF]',
    bar: 'bg-[#64D2FF]',
  },
  Karın: {
    bg: 'bg-[#FFD60A]/12',
    text: 'text-[#FFE14D]',
    border: 'border-[#FFD60A]/25',
    dot: 'bg-[#FFE14D]',
    bar: 'bg-[#FFD60A]',
  },
  Diğer: {
    bg: 'bg-[#8E8E93]/14',
    text: 'text-[#AEAEB2]',
    border: 'border-[#8E8E93]/25',
    dot: 'bg-[#AEAEB2]',
    bar: 'bg-[#8E8E93]',
  },
};

export interface WorkoutSet {
  id: string;
  weight: string;
  reps: string;
  completed: boolean;
  completedAt?: number;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  normalizedName: string;
  muscleGroup: MuscleGroup;
  note?: string;
  assignedByCoach?: boolean;
  sets: WorkoutSet[];
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
  createdAt: number;
}

export interface BodyMeasurements {
  weightKg?: string;
  bodyFatPct?: string;
  chestCm?: string;
  waistCm?: string;
  armCm?: string;
  shoulderCm?: string;
  legCm?: string;
}

export interface WorkoutDay {
  date: string; // YYYY-MM-DD
  title?: string;
  exercises: WorkoutExercise[];
  measurements?: BodyMeasurements;
  updatedAt: number;
}

export interface ExerciseCatalogEntry {
  normalizedName: string;
  name: string;
  muscleGroup: MuscleGroup;
  lastDate: string; // YYYY-MM-DD
  lastSets: { weight: string; reps: string }[];
  maxWeight: number;
  updatedAt: number;
}

export type WeightUnit = 'KG' | 'LB';

export interface UserPreferences {
  weightUnit: WeightUnit;
  weeklyGoalDays: number;
  updatedAt: number;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  weightUnit: 'KG',
  weeklyGoalDays: 4,
  updatedAt: 0,
};

export type UserRole = 'student' | 'coach';

export interface UserProfile {
  uid: string;
  username: string;
  displayName: string;
  role: UserRole;
  coachCode?: string;
  coachId?: string;
  coachName?: string;
  coachNote?: string;
  createdAt: number;
}

export interface StudentRecord {
  profile: UserProfile;
  workouts: Record<string, WorkoutDay>;
  catalog: Record<string, ExerciseCatalogEntry>;
}

export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'local';

export type AppTab = 'weekly' | 'students' | 'progress' | 'settings';
