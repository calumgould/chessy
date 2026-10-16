# Handover: Chessy’s native floating tabs for Expend Mobile

## Goal and status

Bring Chessy’s native tab treatment to Expend: navigation destinations grouped
in the system bar, with a separate **+ create action** where the OS supports it.
Keep Expend’s current create menu and feature flows.

This is a handover spec, not an implemented Expend change. It is based on the
supplied Chessy screenshot, current Chessy source, installed library source, and
a read-only check of `expend-ts/apps/mobile`. Both working trees contain local
changes, so the source files matter more than their current Git commits.

**Evidence limits:** the screenshot shows the iOS appearance, not scroll-end
behaviour, accessibility, or Android support. No builds or device checks were
run for this spec. Items below marked as requirements still need validation.
“Lessons” means constraints visible in the code, not a claimed record of past
bugs or device testing.

## 1. What creates the effect

Chessy uses:

```tsx
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'
```

This is **not** the usual JavaScript `createBottomTabNavigator`, a Paper
bottom bar, or a custom absolute-positioned pill. React Navigation delegates to
`react-native-screens`, which uses `UITabBarController` on iOS and Material
`BottomNavigationView` on Android.

Chessy’s structure is:

```text
NavigationContainer
└─ Native bottom tabs — no tab-level header
   ├─ Boards → native stack → list / analysis / history
   ├─ Settings → native stack
   └─ NewBoard → null screen; action only

Create dialog → Paper Portal, owned outside the tab screens
```

The OS owns the glass, floating shape, selection indicator, spacing and adaptive
layout. Chessy supplies icons and theme tints. There is no hand-built blur,
bottom offset, pill radius or FAB position to copy.

### The + is an action, not a destination

The key Chessy configuration, from
[`RootStack.tsx`](../src/navigation/RootStack.tsx), is:

```tsx
const NewBoardAction = () => null

<Tabs.Screen
  name='NewBoard'
  component={NewBoardAction}
  options={{
    title: 'New board',
    tabBarLabel: '',
    tabBarIcon: { type: 'sfSymbol', name: 'plus' },
    tabBarRole: 'prominent',
    tabBarSelectionEnabled: false,
  }}
  listeners={{ tabPress: openCreateDialog }}
/>
```

- `prominent` asks for special native placement. Only one tab can have this role.
- `tabBarSelectionEnabled: false` keeps the current destination selected.
- `tabPress` opens the create UI without navigating to the null screen.
- The create UI lives outside the action screen, so it does not rely on that
  screen being selected or mounted by a lazy navigator.
- Do **not** substitute `event.preventDefault()`: native tab selection is not
  cancelled by the JavaScript event in this navigator.
- Non-selection does not remove native press feedback. An indicator can move
  during the press and return on release; that is not proof the action became
  the selected route.

**Accessibility caveat:** do not assume Chessy’s blank visual label plus `title`
gives the native button a useful spoken name. Require VoiceOver and TalkBack to
announce “Create item” (or agreed copy). Use a non-blank label if needed. Do not
ship a silent or merely “plus” control to match the screenshot.

## 2. Version and native-build gates

| Package                         | Chessy baseline                         | Expend baseline     |
| ------------------------------- | --------------------------------------- | ------------------- |
| Expo                            | See `package.json`: `~57.0.30` declared | `~57.0.25` declared |
| React Native                    | `0.86.3` declared                       | `0.86.3` declared   |
| `@react-navigation/bottom-tabs` | `7.21.0`                                | `7.19.2`            |
| `react-native-screens`          | `4.30.0`                                | `4.26.2`            |

The native navigator is **experimental**. Its API can change in a minor release;
check the installed types, not just examples for another version.

React Navigation’s general native-tab docs list RN >=0.79, Expo >=53 and
`react-native-screens >=4.30.0`. The inspected Screens release has stricter
requirements: its compatibility table lists RN >=0.84 for Screens >=4.26, and
Screens >=4.25 requires the New Architecture (Fabric). Expend’s RN 0.86.3 meets
that RN requirement, but its installed Screens version is below the documented
native-tab gate.

Plan an approved dependency update before copying the prominent-action options.
Use Chessy’s pair as a known source reference, not permission to upgrade Expend
or proof that every newer pair works.

### Glass is not the same as a prominent button

| Platform    | Expected support from inspected source/docs                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS 27+     | `prominent` can produce the separate button. Native code also needs an SDK/toolchain with the iOS 27 API.                                         |
| iOS 26      | Liquid Glass needs an Xcode 26+ build, but `prominent` does **not** give this separate create button. The system search role has different rules. |
| Earlier iOS | Native tabs can use the older system appearance; do not promise the floating glass design.                                                        |
| Android     | Native Material bar, maximum five items. No prominent-role floating button.                                                                       |

React Navigation’s installed implementation explicitly gates the prominent key
on iOS >=27; Screens also compile-gates the UIKit API. A newer simulator alone
cannot add an API missing from the built binary.

Do not label Create as `search` to force iOS 26 styling. Search has native search
semantics, version-specific behaviour and restrictions on changing its role.
Choose an honest fallback instead.

### Expo scene lifecycle and rebuilds

Chessy enables this through `expo-build-properties` in
[`app.config.ts`](../app.config.ts):

```ts
const config = {
  plugins: [['expo-build-properties', { ios: { enableSceneSupport: true } }]],
}
```

The installed plugin describes this as the Expo SDK 57 scene-lifecycle opt-in
needed for the iOS 27 SDK/Xcode 27. It requires SDK 57.0.23+ and the standard SDK
57 Swift AppDelegate template. Its docs say SDK 58+ includes scene support.

**Expend already has `enableSceneSupport: true`.** Preserve it and verify the
actual generated app/build when upgrading; do not add another scene plugin.
Scene lifecycle support is not a `sceneStyle` layout option.

Chessy pins Screens exactly and excludes it from Expo’s version correction in
[`package.json`](../package.json). If Expend needs the same deliberate override,
document why and obtain approval; do not silence all compatibility checks.

A Screens update changes native code. It needs a new development/release binary,
not just Metro restart or an OTA update. Expo Go is not the validation target.
Keep durable changes in config, not generated Xcode/Gradle files. Native
regeneration, builds and installs need separate task approval.

## 3. Lists: content may pass behind the glass, but must remain reachable

These are different goals:

1. Content may draw underneath a translucent floating bar while scrolling.
2. At the end, the last row, footer and actions must scroll fully clear of it.

The screenshot demonstrates the first. It does not prove the second.

### What Chessy does on iOS

[`HomeScreen.tsx`](../src/screens/HomeScreen.tsx) uses:

```tsx
<SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
  <LegendList
    contentInsetAdjustmentBehavior='automatic'
    contentContainerStyle={{ padding: Dimens.spacing.medium }}
  />
</SafeAreaView>
```

This excerpt shows the inset contract, not a complete list component.

- The wrapper is from `react-native-safe-area-context`. It handles horizontal
  safe areas, not a second top/bottom inset.
- The scroll view asks UIKit to adjust content insets for native bars.
- The small content padding is design spacing, not a guessed tab-bar height.
- Other full-screen scroll views in Chessy also request automatic adjustment.
- Native tabs default `overrideScrollViewContentInsetAdjustmentBehavior` to
  `true` on iOS. That helper searches only the **first descendant chain** for a
  scroll view. It does not fix every list in a complex tree.

For Expend, explicitly configure the actual `LegendList`, Legend `SectionList`
or scroll view. Inbox has a custom header, filter controls, toolbar and nested
wrappers before its list; do not rely on automatic native discovery finding it.
Verify the chosen list version forwards the inset prop.

**Avoid double counting.** Do not combine automatic bottom adjustment, a full
bottom safe-area wrapper and `paddingBottom: tabHeight + insets.bottom` without
checking which layer already owns each inset. The symptom is a large blank tail
or content that jumps as the bar changes.

### Non-scroll screens, fixed footers and Android

`contentInsetAdjustmentBehavior` is an iOS scroll-view facility. It does not
protect fixed buttons, a Paper Portal, detached sheets or Android list content.

React Navigation recommends the tab-aware experimental `SafeAreaView` from
`react-native-screens/experimental` to avoid native tab overlap. This is **not**
the same component/API as the safe-area-context wrapper used by Chessy:

- Screens uses an edge object, such as `edges={{ bottom: true }}`, not an array.
- In the inspected version all its edges default to false; set required edges.
- Android supports `insetType`: `all`, `system`, or `interface`. The native tabs
  report their measured bar height as an interface inset.

For native Android tabs, start with tab-aware bottom protection around screen
content and verify both gesture and three-button navigation. Keep existing
header ownership: adding a second top inset would push Expend’s custom headers
down. For a fixed footer on iOS, use native/tab-aware safe-area layout too.

For a custom floating bar/FAB fallback, reserve its actual overlap using layout
measurement plus the safe-area portion not already handled by its parent.
Put clearance in scrollable content padding/footer so the last item can move
above the overlay; separately inset fixed controls. Leave only design spacing
when the parent already lays content out above the bar.

Do not apply a new global “80px bottom padding” rule. Give each screen one clear
inset owner. Keep scroll indicators, pull-to-refresh, pagination footers, error
states and keyboard-open layouts in the validation pass.

## 4. Expend-specific migration work

Paths in this section are relative to `expend-ts/apps/mobile`.

### Navigator and create menu

Current `src/navigation/stacks/HomeStack.tsx` uses JavaScript tabs:

```text
Inbox | Cards | + CreateItem | Trips | More
```

Its + is a custom `Pressable` with a raised transform. The `CreateItem` screen
uses `lazy: false` and renders `CreateItemSheetModal`, which exposes an imperative
ref. A native port cannot retain `tabBarButton`, React icon elements or React
label render functions unchanged.

Proposed native layout, subject to product approval:

```text
[ Inbox | Cards | Trips | More ]       [ + ]
```

Put the action last for the intended trailing placement; preserve destination
route names and nested stack contracts. Confirm the order and fallback designs
before implementation. Do not drop Trips or another destination to make room.

Use the existing `CreateItemSheetModal`, not Chessy’s board dialog. If moving it
outside the navigator as a sibling:

- Replace the action screen with a null component and non-selecting action.
- Keep one mounted menu/ref owner; do not render a second hidden copy.
- Update its navigation typing/context: it currently uses
  `HomeStackProps<'CreateItem'>`. Preserve direct typed navigation to Inbox and
  More flows rather than adding a generic route dispatcher.
- Preserve receipt scanning, photo/document picking, manual expenses, mileage,
  payment-method selection and transaction-selection behaviour.
- Preserve HomeStack’s Adyen provisioning listener and feature-state sync.
- Preserve permissions, analytics, draft state and cancellation behaviour.

### Native option and icon differences

- Native icons are descriptors, not `<VectorIcon />` render results. Chessy’s
  SF Symbols are iOS-only. Supply supported image/resource descriptors for
  Android, or verify the exact installed API before choosing another icon type.
- Reuse Expend’s existing icon choices/assets where possible; do not add a new
  icon library. Keep `VectorIcon` for ordinary React Native UI.
- Native labels are strings. Port the current Paper label renderers to supported
  native label/tint/font options.
- Do not copy JavaScript `tabBarStyle` height, padding, transform, overflow,
  position or radius options. The native option surface is much smaller.
- On iOS 26+ the system owns the glass background; it cannot be forced to
  Expend’s current solid navigation background through `backgroundColor`.
- Use Expend theme tokens for supported colours; check contrast over real list
  content. Keep nested native-stack headers and custom HomeHeader ownership.
- Audit `src/navigation/types.ts`: native tab screen/navigation types come from
  the unstable entry point, not the current `BottomTabScreenProps` contract.

### Two existing runtime traps to resolve before rollout

**1. `useBottomTabBarHeight()` is not supplied by these native tabs.**

In inspected bottom-tabs 7.21.0, only the JavaScript tab view provides
`BottomTabBarHeightContext`; the native view does not. The hook throws without a
provider. Expend currently calls it in:

- `src/screens/home/expense/ExpenseDetails.tsx`
- `src/screens/home/cards/CardSheet.tsx`

A navigator-only import swap can therefore crash those screens. Replace these
layout assumptions with a supported native-aware strategy before rollout. Do
not hide the problem with a fake constant context provider or `try/catch` around
a hook. Re-check this limitation if adopting another library version.

**2. Sheets assume a fixed 80-unit tab bar.**

Audit these together, including portal/context boundaries:

- `src/navigation/config.ts`: `TAB_BAR_HEIGHT = 80`
- `src/hooks/useBottomSheetDimensions.ts`
- `src/components/common/bottom-sheet/BaseBottomSheetModal.tsx`
- `src/components/common/bottom-sheet/BottomSheetView.tsx`
- `src/hooks/cards/useCardSheetSnapPoints.ts`
- `CardSheet.tsx` and `ExpenseDetails.tsx` bottom-padding calculations

Detached sheets use the fixed height for clearance; max heights and snap points
also subtract it. Native bars can vary with OS, orientation and window size.
Agree whether a sheet floats above the tabs or covers them, then derive layout
from its real host. A Portal outside the tab’s native view tree does not gain
tab-aware insets just because a list elsewhere has them.

Retain `useBottomBarPadding` where Android system-bar clearance is still needed;
do not delete it wholesale or carry its current `bottomPadding - 20` tab-bar
compensation into the native implementation.

### Test selectors and accessibility

Expend’s JavaScript bar passes `tabBarButtonTestID` for the four destinations and
a `testID` to its custom +. The inspected native options do not offer equivalent
`tabBarButtonTestID`/`tabBarButton` forwarding. Plan how existing Maestro flows
will find the native items; inspect the actual accessibility tree and use stable
accessible labels where needed. Do not leave tests targeting removed React
buttons or assume that casting an unsupported option makes it work.

## 5. Switching tabs before opening a nested screen

Chessy has one important sequencing guard in `RootStack.tsx`:

1. Finish creation and close the dialog.
2. If Boards is already visible and selected, navigate to the board.
3. Otherwise mark the open as pending and select Boards.
4. Wait for Boards’ non-closing native tab `transitionEnd`.
5. Check it is still selected, then navigate its nested stack.
6. Clear pending intent on blur/cancel so a late event cannot open stale work.

The lesson is **selected in JavaScript does not always mean appeared natively**.
Avoid changing a nested native stack before its containing tab has appeared.
Do not replace appearance events with an arbitrary timeout.

Expend’s create menu can start on Cards, Trips or More, then open Inbox expense
or upload screens, or More’s vehicle flow. Validate each path with native tabs.
If it needs the same guard, keep the pending destination/params local to the
owning flow, clear stale intent, and retain direct typed navigation. Native
picker return and sheet dismissal also need checks. Do not copy Chessy’s exact
board-specific `pop: true` or `initial: false` semantics without checking the
existing Expend stack behaviour.

## 6. Android and older-iOS decision

This needs an explicit design choice, not a hidden implementation fallback:

| Option                                                                                           | Trade-off                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Native tabs on both platforms; ordinary non-selecting Create item where prominent is unavailable | Smallest native port. Android can keep all five items, but has no detached +. Give Create a useful label.                                                                            |
| Native prominent tabs on supported iOS; retain Expend’s existing JS bar elsewhere                | Limits Android visual change and provides an older-iOS fallback. Maintain two navigator option/type surfaces.                                                                        |
| Custom floating pill plus separate FAB on fallback platforms                                     | Closest composition across OS versions, but a separate UI implementation. Own measurement, insets, keyboard handling, accessibility and animations; no automatic UIKit glass parity. |

Recommendation: use native prominent tabs on supported iOS and keep the existing
bar elsewhere for an initial rollout, unless product explicitly wants a new
Android design. A native Android bar is also valid if platform-native behaviour
matters more than a separate +. This spec does not approve either choice.

Android acceptance must include:

- At most five native items, counting Create. Do not add a sixth later.
- Valid Android icons and meaningful TalkBack names.
- Create opens the menu without selecting a blank screen.
- Back dismisses sheets first and then follows the agreed tab/stack history.
- Gesture navigation, three-button navigation, edge-to-edge and keyboard states
  leave lists and sheet actions reachable.
- If using a custom FAB, it does not collide with expense-screen actions or
  remain floating over screens where it should be hidden.

## 7. Implementation order and acceptance checks

1. Approve destination order, supported-iOS boundary, fallback and sheet policy.
2. Confirm resolved package versions, API types, toolchain and scene support.
   Approve the dependency/native-build work separately.
3. Port the tab shell and create action; keep feature flows intact.
4. Resolve the height-hook consumers and fixed-height sheet assumptions.
5. Audit lists, non-scroll content, fixed controls and create-flow transitions.
6. Update selectors and run focused static, existing-test and device checks.

A release candidate passes only when:

- Each destination retains its own stack. Pressing + never focuses `CreateItem`.
- Create/cancel works from every destination and from a nested details screen.
- All existing create menu branches reach the right screen once, including
  picker cancellation/return, missing-vehicle and payment-selection paths.
- Rapid tab changes during creation do not open stale destinations.
- Long Inbox, card and trip lists scroll their final row/footer above the bar;
  those items remain tappable. Check short, empty, error and loading states too.
- Expense details, card sheets and detached create sheets do not crash, overlap
  the bar or leave an oversized bottom gap.
- Search/keyboard, refresh, pagination and scroll indicators remain usable.
- VoiceOver/TalkBack identify every action and the selected destination.
- Small iPhone, landscape and iPad/window resizing retain reachable navigation.
  Do not assume the iPhone screenshot’s placement on iPad.
- Supported prominent iOS, iOS 26, the oldest supported iOS, and the chosen
  Android fallback are each checked in a binary with the intended dependencies.
- Existing type checks, changed-file lint/format and relevant navigation/create
  tests pass. Add tests only for meaningful regression-prone logic, such as
  pending navigation cancellation; avoid snapshot tests for native glass.

Keep a rollback path to the old tab shell for a staged rollout. An OTA rollback
cannot remove a native dependency update from an installed binary.

## Source and verification notes

Chessy source:

- [`src/navigation/RootStack.tsx`](../src/navigation/RootStack.tsx)
- [`src/navigation/stacks/BoardsStack.tsx`](../src/navigation/stacks/BoardsStack.tsx)
- [`src/screens/HomeScreen.tsx`](../src/screens/HomeScreen.tsx)
- [`src/components/boards/CreateBoardDialog.tsx`](../src/components/boards/CreateBoardDialog.tsx)
- [`app.config.ts`](../app.config.ts) and [`package.json`](../package.json)

Version-sensitive evidence inspected in local dependencies:

- `@react-navigation/bottom-tabs/src/unstable/types.tsx`: prominent role, native
  options and iOS first-descendant scroll inset override.
- `@react-navigation/bottom-tabs/src/unstable/NativeBottomTabView.native.tsx`:
  iOS >=27 gate, native selection prevention, appearance events and icon mapping.
- `@react-navigation/bottom-tabs/src/utils/useBottomTabBarHeight.tsx` and
  `src/views/BottomTabView.tsx`: hook requirement and JS-only height provider.
- `react-native-screens/README.md`: RN compatibility and New Architecture
  requirements for the inspected Screens release.
- `react-native-screens/ios/tabs/host/RNSTabBarController.mm`: compile/runtime
  gate for the prominent UIKit API.
- `react-native-screens/src/components/safe-area/SafeAreaView.types.ts` and
  `android/.../gamma/tabs/container/TabsContainer.kt`: tab-aware safe area and
  Android measured interface insets.
- `expo-build-properties/src/pluginConfig.ts`: SDK 57 scene-support contract.

External reference:
[React Navigation 7 native bottom tabs](https://reactnavigation.org/docs/native-bottom-tab-navigator/).
Live docs may describe a different release; re-check the installed source during
implementation. Android portability here is source-backed guidance, not a claim
that Chessy runs on Android: Chessy configures iOS only.
