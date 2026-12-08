import type { MuscleGroup } from '../types/workout';

export interface LibraryExercise {
  name: string;
  muscleGroup: MuscleGroup;
}

export const EXERCISE_LIBRARY: LibraryExercise[] = [
  // Göğüs
  { name: 'Bench Press (Barbell)', muscleGroup: 'Göğüs' },
  { name: 'Incline Barbell Bench Press', muscleGroup: 'Göğüs' },
  { name: 'Dumbbell Bench Press', muscleGroup: 'Göğüs' },
  { name: 'Incline Dumbbell Press', muscleGroup: 'Göğüs' },
  { name: 'Decline Bench Press', muscleGroup: 'Göğüs' },
  { name: 'Chest Press Machine', muscleGroup: 'Göğüs' },
  { name: 'Incline Chest Press Machine', muscleGroup: 'Göğüs' },
  { name: 'Dumbbell Fly', muscleGroup: 'Göğüs' },
  { name: 'Cable Crossover', muscleGroup: 'Göğüs' },
  { name: 'Pec Deck (Butterfly)', muscleGroup: 'Göğüs' },
  { name: 'Chest Dips', muscleGroup: 'Göğüs' },
  { name: 'Push-Up (Şınav)', muscleGroup: 'Göğüs' },

  // Sırt
  { name: 'Lat Pulldown', muscleGroup: 'Sırt' },
  { name: 'Close-Grip Lat Pulldown', muscleGroup: 'Sırt' },
  { name: 'Pull-Up (Barfiks)', muscleGroup: 'Sırt' },
  { name: 'Barbell Row', muscleGroup: 'Sırt' },
  { name: 'One-Arm Dumbbell Row', muscleGroup: 'Sırt' },
  { name: 'Seated Cable Row', muscleGroup: 'Sırt' },
  { name: 'T-Bar Row', muscleGroup: 'Sırt' },
  { name: 'Machine Row', muscleGroup: 'Sırt' },
  { name: 'Deadlift', muscleGroup: 'Sırt' },
  { name: 'Straight-Arm Pulldown', muscleGroup: 'Sırt' },
  { name: 'Back Extension (Hyperextension)', muscleGroup: 'Sırt' },

  // Omuz
  { name: 'Overhead Press (Barbell)', muscleGroup: 'Omuz' },
  { name: 'Dumbbell Shoulder Press', muscleGroup: 'Omuz' },
  { name: 'Shoulder Press Machine', muscleGroup: 'Omuz' },
  { name: 'Arnold Press', muscleGroup: 'Omuz' },
  { name: 'Dumbbell Lateral Raise', muscleGroup: 'Omuz' },
  { name: 'Cable Lateral Raise', muscleGroup: 'Omuz' },
  { name: 'Front Raise', muscleGroup: 'Omuz' },
  { name: 'Face Pull', muscleGroup: 'Omuz' },
  { name: 'Rear Delt Fly (Reverse Pec Deck)', muscleGroup: 'Omuz' },
  { name: 'Upright Row', muscleGroup: 'Omuz' },
  { name: 'Dumbbell Shrugs (Trapez)', muscleGroup: 'Omuz' },

  // Bacak
  { name: 'Barbell Squat', muscleGroup: 'Bacak' },
  { name: 'Front Squat', muscleGroup: 'Bacak' },
  { name: 'Smith Machine Squat', muscleGroup: 'Bacak' },
  { name: 'Leg Press', muscleGroup: 'Bacak' },
  { name: 'Hack Squat', muscleGroup: 'Bacak' },
  { name: 'Bulgarian Split Squat', muscleGroup: 'Bacak' },
  { name: 'Walking Lunge', muscleGroup: 'Bacak' },
  { name: 'Leg Extension', muscleGroup: 'Bacak' },
  { name: 'Seated Leg Curl', muscleGroup: 'Bacak' },
  { name: 'Lying Leg Curl', muscleGroup: 'Bacak' },
  { name: 'Romanian Deadlift (RDL)', muscleGroup: 'Bacak' },
  { name: 'Hip Thrust', muscleGroup: 'Bacak' },
  { name: 'Standing Calf Raise', muscleGroup: 'Bacak' },
  { name: 'Seated Calf Raise', muscleGroup: 'Bacak' },
  { name: 'Hip Abductor / Adductor', muscleGroup: 'Bacak' },

  // Biceps
  { name: 'Barbell Curl', muscleGroup: 'Biceps' },
  { name: 'EZ-Bar Curl', muscleGroup: 'Biceps' },
  { name: 'Dumbbell Curl', muscleGroup: 'Biceps' },
  { name: 'Hammer Curl', muscleGroup: 'Biceps' },
  { name: 'Incline Dumbbell Curl', muscleGroup: 'Biceps' },
  { name: 'Preacher Curl (Scott Curl)', muscleGroup: 'Biceps' },
  { name: 'Cable Biceps Curl', muscleGroup: 'Biceps' },
  { name: 'Concentration Curl', muscleGroup: 'Biceps' },

  // Triceps
  { name: 'Triceps Rope Pushdown', muscleGroup: 'Triceps' },
  { name: 'Triceps Bar Pushdown', muscleGroup: 'Triceps' },
  { name: 'Overhead Cable Triceps Extension', muscleGroup: 'Triceps' },
  { name: 'Dumbbell Overhead Triceps Extension', muscleGroup: 'Triceps' },
  { name: 'Skull Crusher (EZ-Bar)', muscleGroup: 'Triceps' },
  { name: 'Close-Grip Bench Press', muscleGroup: 'Triceps' },
  { name: 'Triceps Dips', muscleGroup: 'Triceps' },
  { name: 'Single-Arm Cable Pushdown', muscleGroup: 'Triceps' },

  // Karın
  { name: 'Crunch', muscleGroup: 'Karın' },
  { name: 'Cable Crunch', muscleGroup: 'Karın' },
  { name: 'Hanging Leg Raise', muscleGroup: 'Karın' },
  { name: 'Lying Leg Raise', muscleGroup: 'Karın' },
  { name: 'Plank', muscleGroup: 'Karın' },
  { name: 'Russian Twist', muscleGroup: 'Karın' },
  { name: 'Ab Wheel Rollout', muscleGroup: 'Karın' },
  { name: 'Bicycle Crunch', muscleGroup: 'Karın' },

  // Diğer / Kardiyo
  { name: 'Koşu Bandı (Treadmill)', muscleGroup: 'Diğer' },
  { name: 'Eğimli Yürüyüş (Incline Walk)', muscleGroup: 'Diğer' },
  { name: 'Kondisyon Bisikleti', muscleGroup: 'Diğer' },
  { name: 'Eliptik Bisiklet', muscleGroup: 'Diğer' },
  { name: 'Kürek (Rowing Machine)', muscleGroup: 'Diğer' },
  { name: 'Merdiven (Stairmaster)', muscleGroup: 'Diğer' },
  { name: 'Kettlebell Swing', muscleGroup: 'Diğer' },
  { name: "Farmer's Walk", muscleGroup: 'Diğer' },
];
