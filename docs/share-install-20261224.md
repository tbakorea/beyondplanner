# App links and home-screen shortcuts

## Entry points and editions

The existing More menu and the public login page expose one user-triggered card. Free reuses its existing Device storage & install button instead of adding another menu entry. Nothing opens automatically or moves the planner layout. Closing with X or Escape keeps it closed through subsequent navigation/reload; the menu can reopen it at any time. In standalone/fullscreen/iOS standalone mode, or after the browser's `appinstalled` event, only link sharing remains, with installation guidance hidden.

| Edition | Public shared URL | Manifest id / scope | Manifest start URL | Icon |
| --- | --- | --- | --- | --- |
| Beyond Work | https://beyondplanner.vercel.app/login/ | `/dashboard/` (new) | `/dashboard/index.html` | Existing Beyond B/check brand, 180/192/512 PNG |
| Beyond Free | https://beyondplanner.vercel.app/free/ | `/free/` (unchanged) | `/free/` (unchanged) | Existing Beyond B/check brand, unchanged PNGs |

Paid dashboard and login reference the same manifest/touch icon; installing does not bypass the existing login/account entitlement path. The paid edition remains online and registers no service worker. Free's existing manifest/display, worker scope, API restrictions, cache lifecycle, save journal, update guard and records are preserved. Its existing static asset build includes the two new shared UI files, so the card is available offline without a new runtime cache policy.

## Browser behavior

- A retained `beforeinstallprompt` event is prompted only on a user click. Cancel/failure falls back to menu instructions; accepting a prompt is reported as a request, never as completed installation. Completion is stated only after `appinstalled`.
- Safari/iPhone/iPad: share (or More → share) → Add to Home Screen, where supported. iPad desktop-style identification includes MacIntel with touch capability.
- Android/Chromium without an event: browser menu instructions, with no fake install promise. Mac Safari gets File → Add to Dock where supported.
- Known in-app browsers show external-browser/copy-paste instructions instead of attempting an unsupported launch. Detection is necessarily incomplete; a visible disclosure supplies the same universal copy → Safari/Chrome address bar fallback even when the embedded browser is not identifiable. No custom URL schemes or external-browser redirects are used.
- Web open dismisses the card when already in a normal browser, preserving the current draft. In an identified in-app browser it explains external opening instead of claiming it happened.

Reference: [Apple home-screen web app guide](https://support.apple.com/en-az/guide/iphone/iphea86e5236/26/ios/26), [web.dev installation prompt](https://web.dev/learn/pwa/installation-prompt).

## Privacy and verification

Share and copy use fixed public URLs; they never read the current query/hash, account session or planner state. Native share receives only the app name and public URL, and cancellation does not silently copy anything. Clipboard failure selects the public link for manual copying. No push notifications, automatic installation, private record sharing or cross-device data transfer are advertised.

Browser tests exercise the actual login/dashboard/Free entry points, four key screen sizes, task retention, anonymous authentication guard, links containing synthetic secret query/hash values, canceled sharing, blocked clipboard, native prompt acceptance/cancellation, in-app instructions, standalone mode and edition manifests/icons. Native installation events and user agents are controlled fixtures; these tests do not prove installation in the physical iOS/Android system UI or every KakaoTalk/ChatGPT version. Production smoke tests use public pages and temporary anonymous browser records only.
