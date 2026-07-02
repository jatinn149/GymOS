# GYMOS MOBILE RESPONSIVENESS REPORT

**Objective:** Audit GymOS for mobile responsiveness, touch ergonomics, and layout breakages across all viewports (320px, 360px, 390px, 412px, 768px, 1024px, 1440px+).

---

## 1. GLOBAL LAYOUT & NAVIGATION
*   **Issue:** The Sidebar (`w-72`) is hardcoded to be visible at all times. On mobile devices (320px - 412px), this leaves almost 0px for the main content, completely breaking the layout.
*   **Resolution Required:** Implement a responsive layout where the Sidebar converts into a Bottom Navigation Bar (Tab Bar) on screens `< 768px`. This maintains one-handed ergonomics.

## 2. WORKOUT LOGGER (CRITICAL PATH)
*   **Grid Overflow:** The `SetRow` component uses `grid-cols-12`. On a 390px screen, a `col-span-3` input field (for Weight or Reps) becomes ~90px wide, minus gaps. This causes text clipping and incredibly difficult interaction.
*   **Touch Targets:** The RPE buttons (`w-8 h-8`) are exactly 32x32px. Apple/Android UX guidelines mandate a minimum of 44x44px. These are too small for a user with sweaty hands.
*   **Layout Stacking:** The HUD structure (Telemetry left, Center exercises, Rest Timer right) stacks vertically (`order-2`, `order-1`, `order-3`). The Rest Timer ends up at the very bottom of the page, forcing the user to scroll endlessly to see it.
*   **Resolution Required:** 
    *   Refactor `SetRow` to a mobile-friendly flex layout (e.g., Weight/Reps inputs spanning 50% width on mobile, stacking RPE below).
    *   Increase all interactive touch targets (Inputs, Buttons, Toggles) to `min-h-[44px]` and `min-w-[44px]`.
    *   Make the Rest Timer a sticky bottom or top pill on mobile so it remains visible at all times.

## 3. DASHBOARD (MISSION CONTROL)
*   **Excessive Padding:** `MissionControl` uses `p-10` and `p-12` heavily. On a 360px screen, 40-48px of padding on *both* sides leaves only ~260px for actual content.
*   **Card Crowding:** Quick Telemetry stats and PR Targets are forced into multi-column grids that will vertically stretch or truncate text on small screens.
*   **Resolution Required:** Scale paddings down using breakpoints (e.g., `p-6 md:p-10`). Ensure sub-grids (like the 4-column quick metrics) drop to 2-column or 1-column layouts on mobile.

## 4. SUPPLEMENTS (RECOVERY COMMAND)
*   **Input Scaling:** The custom protein input field and Quick Log buttons will squeeze horizontally. 
*   **Visual Bleed:** The heavy `blur-[100px]` effects on the hero cards might cause performance drops (stuttering) on mid-range Android devices.
*   **Resolution Required:** Ensure `grid-cols-2 md:grid-cols-4` scaling is respected. Test CSS blur performance and fall back to optimized SVGs if frame rates drop below 60fps on mobile.

## 5. HISTORY ARCHIVE
*   **Text Sizing:** The `text-6xl` header ("Session Archive") will wrap awkwardly on narrow screens.
*   **Card Layout:** `HistoryLogCard` currently uses a nice `flex-col lg:flex-row` setup, which is good, but the internal "Total Volume" and "PRs" section will look misaligned if not properly spaced in the `flex-col` view.
*   **Resolution Required:** Implement fluid typography (`text-4xl md:text-6xl`). Ensure the expanded set details utilize the same optimized mobile layout as the Workout Logger.

## 6. WORKOUT BUILDER
*   **Interaction Ergonomics:** Moving exercises "up" and "down" using tiny chevron buttons is tedious on mobile.
*   **Grouping Bar:** The fixed bottom "Grouping Bar" for Supersets/Circuits will conflict with a new Bottom Navigation tab bar if not positioned dynamically.
*   **Resolution Required:** Enlarge movement chevrons or implement native-feeling drag handles. Adjust fixed-bottom `z-index` and `bottom` constraints for mobile.

## 7. ANALYTICS
*   **Horizontal Constraint:** Charts will inevitably overflow horizontally or squish data points into unreadable slivers.
*   **Resolution Required:** Implement a wrapping `div` with `overflow-x-auto snap-x` for charts, allowing users to swipe horizontally through their data smoothly without breaking the vertical page layout.

## 8. SETTINGS
*   **Information Density:** Desktop-style cards with inputs side-by-side will break.
*   **Resolution Required:** Stack labels and inputs vertically (`flex-col`) on mobile to mimic a native iOS/Android settings screen layout.

---

### SUMMARY OF ACTION PLAN
1.  **Navigation Shift:** Replace fixed Sidebar with Bottom Tab Bar for mobile.
2.  **Padding & Typography Pass:** Audit all `p-8/10/12` and `text-5xl+` classes and apply `md:` prefixes, providing sensible mobile defaults.
3.  **The Logger Overhaul:** Complete redesign of the `SetRow` and `RestTimer` specifically for mobile thumbs (44px minimums, flex-wrap inputs).
4.  **Performance Pass:** Verify glassmorphism rendering on Chrome Android to ensure 60fps scrolling.