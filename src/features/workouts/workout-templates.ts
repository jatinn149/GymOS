/* eslint-disable @typescript-eslint/no-unused-vars */
export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced'
export type SplitType = 'PPL' | 'Bro Split' | 'Upper Lower' | 'Arnold Split' | 'Full Body' | 'Custom'

export interface TemplateExercise {
  name: string
  sets: number
  reps: string
}

export interface TemplateDay {
  name: string
  exercises: TemplateExercise[]
}

export interface WorkoutTemplate {
  name: string
  days: TemplateDay[]
}

export const WORKOUT_TEMPLATES: Record<SplitType, (level: ExperienceLevel) => WorkoutTemplate> = {
  'PPL': (level) => ({
    name: 'PPL',
    days: [
      {
        name: 'Push Day',
        exercises: [
          { name: 'Barbell Flat Bench Press', sets: level === 'Beginner' ? 3 : 4, reps: '8-12' },
          { name: 'Dumbbell Incline Press', sets: 3, reps: '8-12' },
          { name: 'Cable Fly', sets: 3, reps: '12-15' },
          { name: 'Seated Dumbbell Press', sets: 3, reps: '8-12' },
          { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12-15' },
          { name: 'Tricep Pushdown Rope', sets: 3, reps: '10-15' },
          { name: 'Single Arm Overhead Extension', sets: 3, reps: '10-15' },
        ],
      },
      {
        name: 'Pull Day',
        exercises: [
          { name: 'Lat Pulldown', sets: level === 'Beginner' ? 3 : 4, reps: '8-12' },
          { name: 'Chest Supported Row', sets: level === 'Beginner' ? 3 : 4, reps: '8-12' },
          { name: 'Single Arm Cable Row', sets: 3, reps: '8-12' },
          { name: 'Face Pull', sets: 3, reps: '12-15' },
          { name: 'Bayesian Curl', sets: 3, reps: '8-12' },
          { name: 'Preacher Curl', sets: 3, reps: '10-12' },
        ],
      },
      {
        name: 'Leg Day',
        exercises: [
          { name: 'Bulgarian Split Squat', sets: level === 'Beginner' ? 3 : 4, reps: '8-12' },
          { name: 'Leg Extension', sets: 3, reps: '12-15' },
          { name: 'Hamstring Curl', sets: 3, reps: '12-15' },
          { name: 'Standing Calf Raise', sets: 4, reps: '12-20' },
        ],
      },
    ],
  }),
  'Bro Split': (_level) => ({
    name: 'Bro Split',
    days: [
      {
        name: 'Chest Day',
        exercises: [
          { name: 'Barbell Flat Bench Press', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Incline Press', sets: 3, reps: '8-12' },
          { name: 'Cable Fly', sets: 3, reps: '12-15' },
          { name: 'Pec Deck Fly', sets: 3, reps: '12-15' },
        ],
      },
      {
        name: 'Back Day',
        exercises: [
          { name: 'Lat Pulldown', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Row', sets: 4, reps: '8-12' },
          { name: 'Single Arm Cable Row', sets: 3, reps: '10-12' },
          { name: 'Face Pull', sets: 3, reps: '12-15' },
        ],
      },
      {
        name: 'Shoulders Day',
        exercises: [
          { name: 'Seated Dumbbell Press', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12-15' },
          { name: 'Rear Delt Fly', sets: 4, reps: '12-15' },
        ],
      },
      {
        name: 'Arms Day',
        exercises: [
          { name: 'Bayesian Curl', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Hammer Curl', sets: 3, reps: '10-12' },
          { name: 'Tricep Pushdown Rope', sets: 4, reps: '10-15' },
          { name: 'Single Arm Overhead Extension', sets: 3, reps: '10-15' },
        ],
      },
      {
        name: 'Legs Day',
        exercises: [
          { name: 'Bulgarian Split Squat', sets: 4, reps: '6-10' },
          { name: 'Leg Extension', sets: 4, reps: '10-12' },
          { name: 'Hamstring Curl', sets: 3, reps: '8-12' },
          { name: 'Seated Calf Raise', sets: 4, reps: '15-20' },
        ],
      },
    ],
  }),
  'Upper Lower': (_level) => ({
    name: 'Upper Lower',
    days: [
      {
        name: 'Upper Day',
        exercises: [
          { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-12' },
          { name: 'Lat Pulldown', sets: 3, reps: '8-12' },
          { name: 'Seated Dumbbell Press', sets: 2, reps: '8-12' },
          { name: 'Bayesian Curl', sets: 2, reps: '10-12' },
          { name: 'Tricep Pushdown Rope', sets: 2, reps: '10-12' },
        ],
      },
      {
        name: 'Lower Day',
        exercises: [
          { name: 'Bulgarian Split Squat', sets: 3, reps: '8-12' },
          { name: 'Hamstring Curl', sets: 3, reps: '8-12' },
          { name: 'Leg Extension', sets: 2, reps: '12-15' },
          { name: 'Standing Calf Raise', sets: 3, reps: '12-15' },
        ],
      },
    ],
  }),
  'Arnold Split': (_level) => ({
    name: 'Arnold Split',
    days: [
      {
        name: 'Chest & Back',
        exercises: [
          { name: 'Barbell Flat Bench Press', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Incline Press', sets: 3, reps: '8-12' },
          { name: 'Lat Pulldown', sets: 4, reps: '8-12' },
          { name: 'Dumbbell Row', sets: 4, reps: '8-12' },
        ],
      },
      {
        name: 'Shoulders & Arms',
        exercises: [
          { name: 'Seated Dumbbell Press', sets: 3, reps: '8-12' },
          { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12-15' },
          { name: 'Bayesian Curl', sets: 3, reps: '10-12' },
          { name: 'Tricep Pushdown Rope', sets: 3, reps: '10-12' },
        ],
      },
      {
        name: 'Legs',
        exercises: [
          { name: 'Bulgarian Split Squat', sets: 4, reps: '6-10' },
          { name: 'Hamstring Curl', sets: 3, reps: '8-12' },
          { name: 'Leg Extension', sets: 3, reps: '10-12' },
          { name: 'Standing Calf Raise', sets: 4, reps: '12-15' },
        ],
      },
    ],
  }),
  'Full Body': (_level) => ({
    name: 'Full Body',
    days: [
      {
        name: 'Full Body Session',
        exercises: [
          { name: 'Bulgarian Split Squat', sets: 3, reps: '8-12' },
          { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-12' },
          { name: 'Lat Pulldown', sets: 3, reps: '8-12' },
          { name: 'Seated Dumbbell Press', sets: 2, reps: '10-12' },
          { name: 'Bayesian Curl', sets: 2, reps: '12-15' },
          { name: 'Tricep Pushdown Rope', sets: 2, reps: '12-15' },
        ],
      },
    ],
  }),
  'Custom': (_level) => ({
    name: 'Custom',
    days: [],
  }),
}
