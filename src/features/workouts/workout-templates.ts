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
  'PPL': (level) => {
    if (level === 'Beginner') {
      return {
        name: 'Beginner Push Pull Legs',
        days: [
          {
            name: 'Push A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Pull A',
            exercises: [
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '15' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 2, reps: '12' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '15' }
            ],
          },
          {
            name: 'Push B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 3, reps: '8' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 3, reps: '15' },
              { name: 'Overhead Rope Extension', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Pull B',
            exercises: [
              { name: 'Assisted Pull-up', sets: 3, reps: '10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Rear Delt Fly', sets: 3, reps: '15' },
              { name: 'EZ Bar Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 2, reps: '12' }
            ],
          }
        ],
      }
    } else if (level === 'Intermediate') {
      return {
        name: 'Intermediate Push Pull Legs',
        days: [
          {
            name: 'Push A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Fly', sets: 3, reps: '12' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Pull A',
            exercises: [
              { name: 'Lat Pulldown', sets: 3, reps: '8' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Single Arm Cable Row', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '10' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Push B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 3, reps: '8' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Cable Lateral Raise', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Pull B',
            exercises: [
              { name: 'Assisted Pull-up', sets: 3, reps: '8' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Rear Delt Fly', sets: 3, reps: '12' },
              { name: 'EZ Bar Curl', sets: 3, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else {
      return {
        name: 'Advanced Push Pull Legs',
        days: [
          {
            name: 'Push A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '8-10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '8-10' },
              { name: 'Cable Fly', sets: 3, reps: '12-15' },
              { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '10' },
              { name: 'Close Grip Bench Press', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Pull A',
            exercises: [
              { name: 'Lat Pulldown', sets: 4, reps: '8-10' },
              { name: 'Chest Supported Row', sets: 3, reps: '8-10' },
              { name: 'Single Arm Cable Row', sets: 3, reps: '10' },
              { name: 'Lat Pullover', sets: 3, reps: '12' },
              { name: 'Rear Delt Fly', sets: 4, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '10' },
              { name: 'Incline Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: '6-8' },
              { name: 'Leg Press', sets: 4, reps: '10' },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '8-10' },
              { name: 'Leg Curl', sets: 4, reps: '10-12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' },
              { name: 'Seated Calf Raise', sets: 3, reps: '15' }
            ],
          },
          {
            name: 'Push B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Flat Press', sets: 3, reps: '8-10' },
              { name: 'Cable Fly', sets: 3, reps: '12' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 4, reps: '12' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '10' },
              { name: 'Tricep Pushdown Bar', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Pull B',
            exercises: [
              { name: 'Assisted Pull-up', sets: 4, reps: '8' },
              { name: 'Dumbbell Row', sets: 3, reps: '8-10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Straight Arm Pulldown', sets: 3, reps: '12' },
              { name: 'Face Pull', sets: 4, reps: '12' },
              { name: 'EZ Bar Curl', sets: 3, reps: '10' },
              { name: 'Bayesian Curl', sets: 3, reps: '12' },
              { name: 'Preacher Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    }
  },
  'Bro Split': (level) => {
    if (level === 'Beginner') {
      return {
        name: 'Beginner Bro Split',
        days: [
          {
            name: 'Monday — Chest',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' },
              { name: 'Push-ups', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Tuesday — Back',
            exercises: [
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Straight Arm Pulldown', sets: 3, reps: '12' },
              { name: 'Face Pull', sets: 3, reps: '15' }
            ],
          },
          {
            name: 'Wednesday — Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '15' }
            ],
          },
          {
            name: 'Thursday — Shoulders',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Rear Delt Fly', sets: 3, reps: '15' },
              { name: 'Upright Row', sets: 3, reps: '10' },
              { name: 'Shrugs', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Friday — Arms',
            exercises: [
              { name: 'EZ Bar Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Overhead Rope Extension', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else if (level === 'Intermediate') {
      return {
        name: 'Intermediate Bro Split',
        days: [
          {
            name: 'Monday — Chest',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Tuesday — Back',
            exercises: [
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Dumbbell Row', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Straight Arm Pulldown', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Wednesday — Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Thursday — Shoulders',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12' },
              { name: 'Rear Delt Fly', sets: 3, reps: '12' },
              { name: 'Upright Row', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Friday — Arms',
            exercises: [
              { name: 'EZ Bar Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else {
      return {
        name: 'Advanced Bro Split',
        days: [
          {
            name: 'Monday — Chest',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '8-10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' },
              { name: 'Cable Fly', sets: 3, reps: '12-15' }
            ],
          },
          {
            name: 'Tuesday — Back',
            exercises: [
              { name: 'Lat Pulldown', sets: 4, reps: '8-10' },
              { name: 'Dumbbell Row', sets: 3, reps: '8-10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Single Arm Cable Row', sets: 3, reps: '10' },
              { name: 'Straight Arm Pulldown', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Wednesday — Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: '6-8' },
              { name: 'Leg Press', sets: 4, reps: '10' },
              { name: 'Romanian Deadlift', sets: 3, reps: '8-10' },
              { name: 'Leg Curl', sets: 3, reps: '10' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Thursday — Shoulders',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 4, reps: '8-10' },
              { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12' },
              { name: 'Rear Delt Fly', sets: 4, reps: '12' },
              { name: 'Upright Row', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Friday — Arms',
            exercises: [
              { name: 'EZ Bar Curl', sets: 3, reps: '10' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Skull Crushers', sets: 3, reps: '10' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    }
  },
  'Upper Lower': (level) => {
    if (level === 'Beginner') {
      return {
        name: 'Beginner Upper Lower',
        days: [
          {
            name: 'Upper A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '15' }
            ],
          },
          {
            name: 'Upper B',
            exercises: [
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Face Pull', sets: 3, reps: '15' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower B',
            exercises: [
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '10' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Seated Calf Raise', sets: 3, reps: '15' }
            ],
          }
        ],
      }
    } else if (level === 'Intermediate') {
      return {
        name: 'Intermediate Upper Lower',
        days: [
          {
            name: 'Upper A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Upper B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 3, reps: '8' },
              { name: 'Dumbbell Flat Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower B',
            exercises: [
              { name: 'Leg Press', sets: 3, reps: '10' },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '10' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Seated Calf Raise', sets: 3, reps: '15' }
            ],
          }
        ],
      }
    } else {
      return {
        name: 'Advanced Upper Lower',
        days: [
          {
            name: 'Upper A',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 4, reps: '6-8' },
              { name: 'Lat Pulldown', sets: 4, reps: '8-10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '8-10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Cable Fly', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '10' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: '6-8' },
              { name: 'Romanian Deadlift', sets: 4, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '10' },
              { name: 'Leg Curl', sets: 4, reps: '10' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' },
              { name: 'Seated Calf Raise', sets: 3, reps: '15' }
            ],
          },
          {
            name: 'Upper B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Flat Press', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12' },
              { name: 'Rear Delt Fly', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Lower B',
            exercises: [
              { name: 'Leg Press', sets: 4, reps: '10' },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '8-10' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Leg Extension', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          }
        ],
      }
    }
  },
  'Arnold Split': (level) => {
    if (level === 'Beginner') {
      return {
        name: 'Beginner Arnold Split',
        days: [
          {
            name: 'Chest & Back',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '15' }
            ],
          },
          {
            name: 'Shoulders & Arms',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Rear Delt Fly', sets: 3, reps: '15' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '15' }
            ],
          },
          {
            name: 'Chest & Back',
            exercises: [
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '15' }
            ],
          },
          {
            name: 'Shoulders & Arms',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 3, reps: '15' },
              { name: 'Skull Crushers', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else if (level === 'Intermediate') {
      return {
        name: 'Intermediate Arnold Split',
        days: [
          {
            name: 'Chest & Back',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Dumbbell Row', sets: 3, reps: '10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Shoulders & Arms',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'EZ Bar Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Chest & Back B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 3, reps: '8' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Cable Fly', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Shoulders & Arms B',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 3, reps: '12' },
              { name: 'Skull Crushers', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else {
      return {
        name: 'Advanced Arnold Split',
        days: [
          {
            name: 'Chest & Back',
            exercises: [
              { name: 'Barbell Flat Bench Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '8-10' },
              { name: 'Lat Pulldown', sets: 4, reps: '8-10' },
              { name: 'Dumbbell Row', sets: 3, reps: '8-10' },
              { name: 'Pec Deck Fly', sets: 3, reps: '12' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Shoulders & Arms',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 4, reps: '8-10' },
              { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '10' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'EZ Bar Curl', sets: 3, reps: '10' },
              { name: 'Close Grip Bench Press', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Legs',
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: '6-8' },
              { name: 'Romanian Deadlift', sets: 4, reps: '8' },
              { name: 'Leg Press', sets: 3, reps: '10' },
              { name: 'Leg Curl', sets: 4, reps: '10' },
              { name: 'Bulgarian Split Squat', sets: 3, reps: '8-10' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' }
            ],
          },
          {
            name: 'Chest & Back B',
            exercises: [
              { name: 'Barbell Incline Press', sets: 4, reps: '6-8' },
              { name: 'Dumbbell Flat Press', sets: 3, reps: '8-10' },
              { name: 'Chest Supported Row', sets: 4, reps: '8-10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Cable Fly', sets: 3, reps: '12' },
              { name: 'Lat Pullover', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Shoulders & Arms B',
            exercises: [
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Cable Lateral Raise', sets: 4, reps: '12' },
              { name: 'Skull Crushers', sets: 3, reps: '10' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' },
              { name: 'Bayesian Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    }
  },
  'Full Body': (level) => {
    if (level === 'Beginner') {
      return {
        name: 'Beginner Full Body',
        days: [
          {
            name: 'Workout A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8-10' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Workout B',
            exercises: [
              { name: 'Leg Press', sets: 3, reps: '12' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Seated Cable Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '15' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Workout C',
            exercises: [
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Assisted Pull-up', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '15' },
              { name: 'Standing Calf Raise', sets: 4, reps: '15' },
              { name: 'Cable Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else if (level === 'Intermediate') {
      return {
        name: 'Intermediate Full Body',
        days: [
          {
            name: 'Workout A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 3, reps: '8' },
              { name: 'Barbell Flat Bench Press', sets: 3, reps: '8' },
              { name: 'Lat Pulldown', sets: 3, reps: '10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '10' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Workout B',
            exercises: [
              { name: 'Romanian Deadlift', sets: 3, reps: '10' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '10' },
              { name: 'Dumbbell Row', sets: 3, reps: '10' },
              { name: 'Dumbbell Lateral Raise', sets: 3, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '12' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Workout C',
            exercises: [
              { name: 'Leg Press', sets: 3, reps: '10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 3, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    } else {
      return {
        name: 'Advanced Full Body',
        days: [
          {
            name: 'Workout A',
            exercises: [
              { name: 'Barbell Back Squat', sets: 4, reps: '6-8' },
              { name: 'Barbell Flat Bench Press', sets: 4, reps: '6-8' },
              { name: 'Lat Pulldown', sets: 4, reps: '8-10' },
              { name: 'Seated Dumbbell Press', sets: 3, reps: '8-10' },
              { name: 'Tricep Pushdown Rope', sets: 3, reps: '12' },
              { name: 'Dumbbell Curl', sets: 3, reps: '10' }
            ],
          },
          {
            name: 'Workout B',
            exercises: [
              { name: 'Romanian Deadlift', sets: 4, reps: '8' },
              { name: 'Dumbbell Incline Press', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Row', sets: 3, reps: '8-10' },
              { name: 'Dumbbell Lateral Raise', sets: 4, reps: '12' },
              { name: 'Leg Curl', sets: 3, reps: '10' },
              { name: 'Dumbbell Hammer Curl', sets: 3, reps: '12' }
            ],
          },
          {
            name: 'Workout C',
            exercises: [
              { name: 'Leg Press', sets: 4, reps: '10' },
              { name: 'Machine Chest Press', sets: 3, reps: '10' },
              { name: 'Chest Supported Row', sets: 3, reps: '10' },
              { name: 'Face Pull', sets: 4, reps: '12' },
              { name: 'Standing Calf Raise', sets: 4, reps: '12' },
              { name: 'Cable Curl', sets: 3, reps: '12' },
              { name: 'Single Arm Overhead Extension', sets: 3, reps: '12' }
            ],
          }
        ],
      }
    }
  },
  'Custom': (_level) => ({
    name: 'Custom',
    days: [],
  }),
}
