# Expo Web preview

The [Expo example](../example-expo) has a browser tour that starts on Home,
navigates to `/details/42` and scrolls to a real **Save for later** button.
Use the packed build from this branch. The published 0.6.0 package predates
these changes.

## Run the production example

From the repository root:

```sh
yarn install
artifacts="$(mktemp -d)"
npm pack --pack-destination "$artifacts"
npm --prefix example-expo ci
npm --prefix example-expo install --no-save "$artifacts"/*.tgz
cd example-expo
npm run export:web
npx serve -s dist/web -l 4173
```

Open <http://localhost:4173>. The `-s` option serves `index.html` for a
direct visit to `/details/42`. Configure the same fallback on your host
for Expo's `web.output: "single"` mode.

## Integrate a tour

1. Follow the [Expo Router setup](guide.md#expo-router). Install the browser
   dependencies with `npx expo install react-dom react-native-web @expo/metro-runtime`.
2. Keep `ShowOffProvider` in the root layout so it stays mounted across routes.
   The example uses [localStorage](../example-expo/storage.web.ts) in the
   browser and SQLite on native. Choose a stable adapter for your app.
3. Use a focusable `Pressable` with `accessibilityRole="button"` for a press
   step. Put the target ref on that control. Pass the scroll ref to
   `useShowOffTarget` for a target below the fold. See the
   [details screen](../example-expo/app/details/%5Bid%5D.web.tsx).
4. Give each step a short title and instructions. The dialog's accessible
   name includes the title, body and progress. Tab and Shift+Tab move between
   the actions and any interactive target. Escape skips the tour.

## Verification and limits

Tested with the SDK 58 production export in Playwright Chromium 160 on macOS.
Stop the preview server, then run `npx playwright install chromium --only-shell`
and `npm run test:web` from `example-expo`. The tests start their own server.
They check keyboard and pointer activation, focus, SVG geometry after scroll
and resize, route changes and nested refresh.

Web draws the SVG cutout directly without the native spotlight transition.
The example covers a client-rendered stack and a vertical ScrollView. Other
browsers, SSR, native modal equivalents and bottom sheets have not been
verified. The browser focus boundary uses `inert`. Custom tooltips should
provide keyboard-operable actions.

### Human review required for [#34](https://github.com/ApplauseLab/show-off/issues/34)

Use a keyboard and a screen reader. Record the browser, OS, assistive
technology and any unexpected announcements or focus changes in the issue.

- Tab to **Start web tour** and press Enter. Confirm the title, instructions
  and progress are announced. Check visible focus in both tab directions.
- Press Escape. Focus should return to **Start web tour**. Start again,
  choose **Next**, and check that the guide scrolls to the save button.
- Tab to **Save for later**, then press Enter. Confirm the guide is saved
  once and the final step is announced. Background links should stay out of
  the tab order during the tour.
- Choose **Done**. If the starting screen is gone, focus should land on
  **Saved to reading list**. Refresh the nested route and check it still loads.
