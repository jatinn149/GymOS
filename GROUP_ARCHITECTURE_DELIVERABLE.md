# Group Architecture Deliverable

This document addresses all the safety requirements and outlines the implementation plan for the Group-Based Workout Architecture.

## 1. Files Changed
*   **`src/utils/workout/group-adapter.ts`**: Implements `adaptExercisesToGroups` and `flattenGroups` to handle legacy compatibility and DB operations.
*   **`src/stores/use-active-workout.ts`**: Refactors state to `groups: WorkoutGroup[]` and `activeGroupIndex: number`, removing flat `exercises` for active tracking while maintaining the legacy migration logic.
*   **`src/features/workouts/components/WorkoutBuilder.tsx`**: UI updates to support grouping exercises (e.g., Superset, Circuit) during template creation.
*   **`src/features/workouts/components/WorkoutLogger.tsx`**: Renders nested groups. Updates Rest Timer logic for group-level execution and Abort Flow for safe state clearing.
*   **`src/app/dashboard/history/page.tsx`**: Wraps loaded historical flat logs with `GroupAdapter.adaptExercisesToGroups` for group-aware rendering. DB remains completely untouched.
*   **`supabase/schema.sql`**: Needs a safe migration to add nullable `group_id`, `group_type`, `group_order` to `workout_exercises` to persist grouping in templates without affecting legacy rows.

## 2. Zustand Changes
*   **State**: Replace `activeExerciseIndex` with `activeGroupIndex`. Introduce `groups: WorkoutGroup[]`.
*   **Actions**: `updateSet`, `addSetToExercise` now take `groupIndex` and `exerciseIndex`.
*   **Migration**: Zustand's `persist.migrate` function handles local storage updates, safely converting any active legacy flat `exercises` state into `groups` upon the user's next session.

## 3. Builder Changes
*   Drag-and-drop or explicit "Group Together" UI to combine exercises.
*   Converts builder state from flat exercises to grouped sets.
*   Saves groups to `workout_exercises` using `group_id` and `group_type`. Legacy templates naturally fall back to `group_id = null` (Straight Sets).

## 4. Logger Changes
*   UI maps over `groups` -> `exercises` -> `sets`.
*   Active state tracks the current *Group*.
*   When a set is completed, logic checks if the rest timer should start. If the group is a Superset or Circuit, the timer only starts when the *last* exercise in the current set round is completed.

## 5. History Validation
*   **Immutable Rule**: We will NOT mutate `set_logs` or historical `workout_logs`.
*   **Render Layer**: `dashboard/history/page.tsx` will query the flat `set_logs`, pass them through `GroupAdapter.adaptExercisesToGroups`, and render them sequentially as `straight_sets`, matching exactly what the legacy user experienced.

## 6. Match Previous Validation
*   `matchPrevious` uses `WorkoutService.getPreviousPerformance(userId, exerciseId)`.
*   Because `set_logs` remains flat and keyed by `exercise_id`, the group architecture has **zero impact** on this query. The exact historical weight/reps will still populate correctly for any given exercise inside a group.

## 7. PR Validation
*   `PRService.getExercisePRs` queries `set_logs` by `exercise_id`.
*   Since we flatten all groups prior to saving to `set_logs`, PR detection, Volume tracking, and e1RM calculations continue to operate normally on the flat structure.

## 8. Recovery Validation
*   Recovery logic utilizes total volume and sets logged.
*   Flattening the groups before saving ensures that the backend analytics systems see the exact same data structure as before.

## 9. Performance Metrics
*   **Render Time**: Mapping over `groups.exercises` instead of `exercises` introduces an O(G * E) loop. Given G < 10 and E < 5, render time impact is negligible (< 1ms).
*   **State Updates**: Zustand's nested updates use spread operators `[...state.groups]`. At current scale, input latency will remain imperceptible.
*   **Timers**: Timer state remains flat and top-level, ensuring no re-render delays during countdowns.

## 10. Remaining Risks
*   **Database Schema Migration**: Adding `group_id`, `group_type`, `group_order` to `workout_exercises`. Since existing rows will have `NULL`, we must ensure the backend handles `NULL` as `straight_set`.
*   **Complex Interleaved Sets**: Ensuring that a user who logs A1 -> B1 -> A2 -> B2 gets the rest timer started correctly after B1 and B2, but not after A1 and A2.

---
**Status**: Ready for implementation. Awaiting your final approval.
