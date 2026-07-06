export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          name: string | null
          age: number | null
          height: number | null
          current_weight: number | null
          experience_level: 'beginner' | 'intermediate' | 'advanced' | 'elite' | null
          goal: 'strength' | 'hypertrophy' | 'endurance' | 'maintenance' | null
          preferred_split: string | null
          hydration_target: number
          creatine_usage: boolean
          ai_aggressiveness: 'conservative' | 'balanced' | 'aggressive'
          created_at: string
          updated_at: string
          tracking_preferences: {
            protein: boolean
            hydration: boolean
            supplements: boolean
            selected_supplements: string[]
          } | null
        }
        Insert: {
          id: string
          name?: string | null
          age?: number | null
          height?: number | null
          current_weight?: number | null
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | 'elite' | null
          goal?: 'strength' | 'hypertrophy' | 'endurance' | 'maintenance' | null
          preferred_split?: string | null
          hydration_target?: number
          creatine_usage?: boolean
          ai_aggressiveness?: 'conservative' | 'balanced' | 'aggressive'
          created_at?: string
          updated_at?: string
          tracking_preferences?: {
            protein: boolean
            hydration: boolean
            supplements: boolean
            selected_supplements: string[]
          } | null
        }
        Update: {
          id?: string
          name?: string | null
          age?: number | null
          height?: number | null
          current_weight?: number | null
          experience_level?: 'beginner' | 'intermediate' | 'advanced' | 'elite' | null
          goal?: 'strength' | 'hypertrophy' | 'endurance' | 'maintenance' | null
          preferred_split?: string | null
          hydration_target?: number
          creatine_usage?: boolean
          ai_aggressiveness?: 'conservative' | 'balanced' | 'aggressive'
          created_at?: string
          updated_at?: string
          tracking_preferences?: {
            protein: boolean
            hydration: boolean
            supplements: boolean
            selected_supplements: string[]
          } | null
        }
      }
      exercises: {
        Row: {
          id: string
          name: string
          primary_muscle: string
          secondary_muscles: string[] | null
          category: 'compound' | 'isolation' | null
          movement_pattern: 'push' | 'pull' | 'squat' | 'hinge' | 'lunge' | 'carry' | 'isolation' | null
          difficulty_level: number | null
          created_at: string
        }
      }
      workouts: {
        Row: {
          id: string
          user_id: string
          name: string
          split_day: string | null
          created_at: string
        }
      }
      workout_logs: {
        Row: {
          id: string
          user_id: string
          workout_id: string | null
          started_at: string
          ended_at: string | null
          fatigue_score: number | null
          notes: string | null
          created_at: string
        }
      }
      set_logs: {
        Row: {
          id: string
          workout_log_id: string
          exercise_id: string
          set_number: number
          weight: number
          reps: number
          is_pr: boolean
          rpe: number | null
          created_at: string
        }
      }
    }
  }
}
