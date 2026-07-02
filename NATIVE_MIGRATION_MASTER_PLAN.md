# GYMOS MOBILE — NATIVE ANDROID MIGRATION MASTER PLAN

## PHASE 1 — COMPLETE MIGRATION AUDIT

### SECTION 1: Reusable Files (Preserved Logic)
The following core business logic, schemas, and state management can be ported directly to React Native with zero to minimal modifications.
*   **`src/services/*`**: All API interactions (`workout-service.ts`, `recovery-service.ts`, `pr-service.ts`, `ai-service.ts`). Fetching logic using `@supabase/supabase-js` is fully platform-agnostic.
*   **`src/stores/use-active-workout.ts`**: Zustand works perfectly in React Native. The only change required is swapping `localStorage` for `@react-native-async-storage/async-storage` in the persist middleware.
*   **`src/types/schemas.ts` & `src/types/database.ts`**: Zod schemas and TypeScript types are fully reusable.
*   **`src/utils/workout/group-adapter.ts`**: Core algorithms for flattening/unflattening supersets remain intact.
*   **`src/features/workouts/workout-templates.ts`**: Static template definitions.
*   **`supabase/schema.sql`**: The entire backend database, RLS policies, and triggers remain 100% untouched.

### SECTION 2: Rewrite Required (UI & Platform)
The following files rely on DOM elements (`<div>`, `<span>`) or Next.js specific features and must be completely rewritten using React Native primitives (`<View>`, `<Text>`) and Expo Router.
*   **`src/app/*`**: Next.js App Router paradigm must be mapped to Expo Router. Server Actions must be replaced with direct Supabase client calls or edge functions.
*   **`src/components/ui/*`**: Radix UI web components (Buttons, Dialogs, Inputs) must be rewritten using React Native equivalents (e.g., standardizing around NativeWind for styling).
*   **`src/components/dashboard/*`**: `MissionControl`, `RecoveryCommandCenter`, etc.
*   **`src/features/workouts/components/*`**: `WorkoutLogger`, `WorkoutBuilder`, `PlateCalculator`.
*   **`src/animations/*`**: Framer Motion must be replaced with `react-native-reanimated` or `moti`.

### SECTION 3: Migration Complexity
*   **Auth**: **Low**. Supabase React Native auth with async storage is straightforward.
*   **Dashboard**: **Medium**. Translating complex flexbox/grid layouts and glassmorphism to native requires careful styling.
*   **Workout Logger**: **High**. Complex state, background timers, gestures (swipe to complete sets), and handling keyboard avoiding views for inputting weight/reps.
*   **Workout Builder**: **High**. Drag-and-drop lists (using libraries like `react-native-draggable-flatlist`) for rearranging and grouping exercises.
*   **Analytics / History**: **Medium**. Requires integrating a native charting library (e.g., `react-native-gifted-charts`).
*   **Supplements / Recovery**: **Low**. Simple forms, progress rings (easily achieved with SVG/Reanimated).

### SECTION 4: Estimated Reuse %
*   **Code Reusable (Business Logic, State, Types, Database):** 45%
*   **Code Rewrite (UI, Routing, Styling, Animations):** 55%

---

## PHASE 2 — MOBILE ARCHITECTURE

### Stack
*   **Framework:** React Native + Expo (Managed Workflow)
*   **Language:** TypeScript
*   **Styling:** NativeWind (Tailwind for React Native)
*   **Navigation:** Expo Router (File-based routing)
*   **Backend & Auth:** Supabase (`@supabase/supabase-js`)
*   **Data Fetching:** TanStack Query (`@tanstack/react-query`)
*   **State Management:** Zustand + AsyncStorage
*   **Animations:** React Native Reanimated + Moti
*   **Haptics:** `expo-haptics`
*   **Icons:** `lucide-react-native`

### Folder Structure
```text
gymos-mobile/
├── app/                  # Expo Router Navigation
│   ├── (auth)/           # Login, Onboarding
│   ├── (tabs)/           # Main App Tabs (Dashboard, History, Analytics, Settings)
│   ├── workout/          # Full-screen Workout Logger flow
│   └── _layout.tsx
├── src/
│   ├── assets/           # Fonts, Images, Audio (Timer sounds)
│   ├── components/
│   │   ├── ui/           # Reusable native primitives (Button, Card, Input)
│   │   └── shared/       # ProtocolMetrics, Heatmaps
│   ├── features/         # Feature-specific logic & screens
│   │   ├── workouts/
│   │   ├── recovery/
│   │   └── analytics/
│   ├── services/         # Reused: PRService, RecoveryService, WorkoutService
│   ├── stores/           # Reused: useActiveWorkout (updated for AsyncStorage)
│   ├── hooks/
│   ├── lib/              # Supabase RN client init, NativeWind config
│   └── types/            # Reused: Zod schemas, DB types
├── app.json              # Expo config (Bundle ID, Permissions, Splash screen)
└── tailwind.config.js
```

---

## PHASE 3 — DESIGN SYSTEM MIGRATION

**Philosophy:** Native Android Premium. Thumb-friendly, fast, haptic-rich.

*   **Colors:** Preserving Matte Black (`#0a0a0a`), Graphite (`#1a1a1a`), and Forest Green (`#16a34a`).
*   **Typography:** System native fonts (San Francisco/Roboto) or a highly legible custom sans-serif. Large, heavy headings.
*   **Glassmorphism:** Achieved via `expo-blur` (`BlurView`) layered over dark backgrounds, rather than CSS backdrop-filter.
*   **Ergonomics:** 
    *   Bottom Tab navigation for core modules.
    *   Primary actions (Log Set, Complete Workout) positioned at the bottom of the screen.
    *   Swipe gestures (e.g., swipe a set to mark as complete).

---

## PHASE 4 — SCREEN MAPPING

| Web Origin | Native Destination | Implementation Notes |
| :--- | :--- | :--- |
| **Landing Page** | **Native Welcome Screen** | High-impact video/image background, simple Auth buttons. |
| **Login / Sign Up** | **Auth Flow** | Bottom sheet modal or dedicated screen. Bio-auth (FaceID/Fingerprint) integration. |
| **Dashboard** | **(tabs)/index (Home)** | Scrollable feed. PR Targets, Quick Telemetry, Haptic entry to workouts. |
| **Workout Builder** | **workout/builder** | Draggable flat list for exercises. Tap to group (Superset). |
| **Workout Logger** | **workout/active** | Keeps screen awake (`expo-keep-awake`). Bottom sheet for Plate Calculator. |
| **History** | **(tabs)/history** | Native section list, expandable cards. |
| **Supplements** | **(tabs)/recovery** | Recovery Command Center. Reanimated progress rings. |
| **Analytics** | **(tabs)/analytics** | Native charts. Muscle recovery heatmap. |
| **Settings** | **(tabs)/settings** | System config, profile edit, logout. |

---

## PHASE 5 — NATIVE FEATURE UPGRADES

*   **Haptic Feedback (`expo-haptics`)**:
    *   *Light*: Changing a set type, tapping a quick-log hydration button.
    *   *Medium*: Completing a working set.
    *   *Heavy*: Hitting a new PR.
*   **Push Notifications (`expo-notifications`)**:
    *   Scheduled local notifications: "You haven't logged your 5g Creatine yet today."
    *   "Tomorrow is Leg Day. Readiness is 92%. Prepare for overload."
*   **Lock Screen / Background Timer**:
    *   Integrate background task processing or live activities (if applicable) so the rest timer continues and triggers a local notification/alarm when rest is over, even if the phone is locked.
*   **Keep Awake (`expo-keep-awake`)**:
    *   Automatically prevent the screen from turning off while the Workout Logger is active.
*   **Offline Mode**:
    *   Store queued workout logs in AsyncStorage or WatermelonDB if the network fails. 
    *   Implement a background sync queue that pushes data to Supabase when connectivity is restored.

---

## PHASE 6 — MIGRATION ROADMAP

**Phase 1: Foundation (Days 1-3)**
*   Init Expo project, configure NativeWind, setup absolute imports.
*   Configure Supabase client for React Native (using AsyncStorage for auth persistence).
*   Port schemas, types, and services.

**Phase 2: Authentication & Navigation (Days 4-5)**
*   Implement Expo Router tab layout.
*   Build Native Welcome Screen, Login, and Onboarding flow.

**Phase 3: Core Telemetry & Recovery (Days 6-8)**
*   Build `(tabs)/index` (Dashboard Home) with PR Target and Intelligence.
*   Build `(tabs)/recovery` (Recovery Command Center) with Reanimated progress rings and haptic quick-log buttons.

**Phase 4: The Training Engine (Days 9-14) [CRITICAL PATH]**
*   Port `useActiveWorkout` to use AsyncStorage.
*   Build Workout Logger UI: Keyboard avoiding views, horizontal scrolling for groups, swipe-to-complete.
*   Implement Rest Timer with background notifications.
*   Build Plate Calculator bottom sheet.

**Phase 5: Builder & History (Days 15-18)**
*   Build Protocol Architect (Workout Builder) with drag-and-drop.
*   Build Training Legacy (History) with expandable native cards.

**Phase 6: Polish & Performance (Days 19-21)**
*   Implement Haptic Engine across all touchpoints.
*   Setup Offline Sync Queue for the logger.
*   Test on physical Android device.

---

## PHASE 7 — APK DELIVERY PLAN

1.  **Development Build**: Utilize Expo Go for rapid iteration. We can test on physical devices instantly by scanning a QR code.
2.  **Internal Testing Build (APK)**: We will use EAS (Expo Application Services) Build to generate `.apk` files (`eas build -p android --profile preview`). This allows direct installation on your Android device without Play Store approval.
3.  **Release Build (AAB)**: For final production, we will generate an Android App Bundle (`.aab`) using `eas build -p android --profile production`.
4.  **Play Store Delivery**: The `.aab` will be signed with a production keystore and uploaded to the Google Play Console for closed testing, and eventually, production release.

---

## PHASE 8 — RISK ANALYSIS

| Risk Category | Identification | Mitigation Strategy |
| :--- | :--- | :--- |
| **Technical** | Background timer execution when phone is locked. Android often kills inactive background tasks. | Use `expo-notifications` to schedule a local notification matching the rest time, ensuring the user is alerted even if the app is suspended. |
| **Data** | Losing workout progress if the app crashes or network drops during a 2-hour session. | Heavy reliance on `zustand/persist` with `AsyncStorage`. Every set logged is written to local disk immediately. Add a network check before calling `WorkoutService.saveWorkoutSession`. |
| **Migration** | Re-creating the UI logic takes longer than expected due to React Native flexbox quirks. | Stick strictly to NativeWind to maintain visual consistency with the web version. Avoid complex custom layouts where standard lists work better. |
| **Performance** | Rendering a large workout history or complex workout log can cause frame drops. | Use `FlashList` or `FlatList` with properly memoized components (`React.memo`) to ensure 60fps scrolling. |

---

## PHASE 9 — FINAL DECISION

**Should GymOS become: 3. Android First (Native Only)**

**Justification:**
GymOS is fundamentally a **Training Operating System**. It is used in the gym, on the floor, between sets, with sweaty hands. 
*   **Ergonomics**: Web apps shrink to fit phones, but they lack native swipe gestures, bottom-sheet fluidity, and keyboard management (crucial when typing weights and reps).
*   **Hardware Access**: A true OS requires haptic feedback to confirm a set is logged without looking, background timers that notify you when the phone is locked, and wake-locks to keep the screen on. Browsers cannot reliably do this.
*   **The Vibe**: You requested a premium feel akin to Whoop or Tesla. That standard of tactile, instant, fluid interaction is only achievable via a compiled native application.

Transitioning to Native Android is the correct, definitive path for the evolution of GymOS.

---
**STATUS:** AUDIT COMPLETE. WAITING FOR APPROVAL TO INITIALIZE EXPO PROJECT.