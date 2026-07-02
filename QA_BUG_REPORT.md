# GYMOS BUG HUNTING OPERATION — FINAL QA REPORT

## CRITICAL BUGS
*(Breaks core functionality)*

**1. Analytics Data Mapping Failure**
*   **Severity:** CRITICAL
*   **Reproduction Steps:** Navigate to `/dashboard/analytics`.
*   **Expected Result:** V3 Analytics dashboard loads with detailed muscle group progression, relative development, and recent PRs.
*   **Actual Result:** The page likely crashes or displays empty states because `AnalyticsService.getAnalyticsV3Data` contains explicit placeholders (`return false // Placeholder for complex mapping`). `recentPRs` is hardcoded to an empty array `[]`. `relativeDevelopment` mapping is broken because `strengthTrend` is hardcoded to `0`.
*   **Root Cause:** The `AnalyticsService` was upgraded to an interface (`AnalyticsV3Data`) but the actual mapping logic from the Supabase views was never implemented.
*   **Recommended Fix:** Rewrite `AnalyticsService.ts` to properly aggregate and map `v_exercise_progression`, `v_weekly_muscle_volume`, and `set_logs` (for PRs) into the strict `AnalyticsV3Data` interface.

**2. Workout Builder UUID Collisions**
*   **Severity:** CRITICAL
*   **Reproduction Steps:** Create a custom split. Add multiple exercises to a day. Reorder them or save the workout.
*   **Expected Result:** Exercises are tracked uniquely and saved to the database.
*   **Actual Result:** React key warnings trigger in the console. Potential data corruption when saving to Supabase if foreign keys or instance IDs overlap.
*   **Root Cause:** `WorkoutBuilder.tsx` relies heavily on `Math.random().toString(36).substr(2, 9)` to generate IDs for new days and exercise instances (e.g., lines 87, 176, 191, 198). This is not cryptographically secure and causes hydration mismatches in React.
*   **Recommended Fix:** Replace all `Math.random()` ID generators with the native `crypto.randomUUID()` available in modern browsers.

---

## HIGH PRIORITY BUGS
*(User-facing failures)*

**3. State Race Condition in Active Workout Store**
*   **Severity:** HIGH
*   **Reproduction Steps:** Open two tabs. Start a workout in Tab A. Go to Tab B and try to modify the active workout.
*   **Expected Result:** Changes sync or tab B warns about an active session.
*   **Actual Result:** `useActiveWorkout` uses `localStorage` via Zustand persist. However, cross-tab synchronization is not explicitly handled, which can lead to the active workout state diverging or overwriting itself if a user switches devices mid-workout.
*   **Root Cause:** Zustand persist does not actively listen for `storage` events across tabs by default without additional configuration.
*   **Recommended Fix:** Add cross-tab synchronization to the Zustand persist configuration or rely entirely on a backend heartbeat for active session tracking.

**4. Potential Abort Leakage**
*   **Severity:** HIGH
*   **Reproduction Steps:** Start workout. Complete 2 sets. Click "Abort Session".
*   **Expected Result:** No data is saved to the database.
*   **Actual Result:** The frontend clears the Zustand store correctly, but if the user has already navigated to the 'Supplements' page mid-workout (using the new bottom nav), the active state might hang in memory if not explicitly unmounted.
*   **Root Cause:** The `useActiveWorkout` reset function clears local state, but doesn't guarantee garbage collection of any background timers initiated by `useEffect`.
*   **Recommended Fix:** Ensure all `setInterval` calls in `WorkoutLogger` are rigorously cleared on component unmount, even during an abort sequence.

---

## MEDIUM PRIORITY BUGS
*(Bad UX / incorrect behavior)*

**5. Rest Timer Floating Pill Collision**
*   **Severity:** MEDIUM
*   **Reproduction Steps:** Start a workout on mobile (iPhone 13 size). Trigger the rest timer. Open the Plate Calculator bottom sheet.
*   **Expected Result:** Plate calculator appears above the timer, or timer hides.
*   **Actual Result:** The fixed `bottom-6` positioning of the sticky rest pill collides with the z-index of Radix UI dialogs/bottom sheets.
*   **Root Cause:** CSS stacking context issues with `z-50` on the motion div.
*   **Recommended Fix:** Tie the Rest Timer visibility to the active state of any global modals, or ensure its `z-index` is strictly managed below Dialog overlays.

---

## LOW PRIORITY BUGS
*(Cleanup opportunities)*

**6. Hardcoded Placeholders in Input Fields**
*   **Severity:** LOW
*   **Reproduction Steps:** Open Onboarding or Workout Logger. Look at empty input fields.
*   **Expected Result:** Placeholder text provides context.
*   **Actual Result:** Several files (e.g., `OnboardingFlow.tsx`, `WorkoutLogger.tsx`) contain hardcoded placeholders like `"e.g. John Doe"`, `"e.g. 185"`, `"Capture mechanical insights..."`. While functional, these feel less premium than dynamic, personalized placeholders.
*   **Recommended Fix:** Standardize placeholder text across the app.

---

## PLACEHOLDER CONTENT & FAKE DATA
*   **`src/services/analytics-service.ts`**: The entire `getAnalyticsV3Data` method returns almost completely mocked/empty structures (`strengthTrend: 0`, `recentPRCount: 0`).
*   **`src/stores/use-active-workout.ts`**: Contains a `TODO: Implement historical streak tracking`. The current implementation simply duplicates the current streak into the longest streak.
*   **`src/services/ai-service.ts`**: Contains `// Ensure no insane weight jumps` comment and hardcoded `Math.min(set.weight, 500)` which acts as a fake sanity cap rather than using actual biomechanical heuristics.

---

## DATA INTEGRITY ISSUES
*   **Incomplete Foreign Key Fetching**: In `ProfileService.ts`, the `getAthleteStats` method attempts to count total PRs using a `.eq('is_pr', true)` query, but due to PostgREST limitations on counting via inner joins on nested views, the query may return incorrect counts if the user deletes a workout but the set logs somehow orphan (though cascading deletes *should* prevent this).

---

## MOBILE UX ISSUES
*   **Scroll Trapping in Builder**: In `WorkoutBuilder.tsx`, on small screens (320px), if a user adds many exercises, the parent container's `pb-32` might not be enough to prevent the last exercise from being hidden under the new Mobile Bottom Nav.
*   **Touch Targets**: While most buttons were upgraded to 44px, the `Match Prev` absolute positioned button in `WorkoutLogger` on desktop translates awkwardly to mobile and can be mis-clicked due to its proximity to the input field edges.

---

## TOP 5 FIXES REQUIRED IMMEDIATELY
1.  **Rewrite `AnalyticsService.ts`** to actually map data to the V3 interface. The entire Analytics page is currently a facade.
2.  **Replace `Math.random()`** with `crypto.randomUUID()` in the Workout Builder to prevent React key collision warnings and potential data corruption.
3.  **Implement Longest Streak logic** in `ProfileService.ts` instead of duplicating the current streak.
4.  **Fix z-index collisions** between the new Mobile Rest Timer pill and the Plate Calculator / Dialog components.
5.  **Audit Zustand Persist** to handle multi-tab synchronization to prevent active workout data loss.