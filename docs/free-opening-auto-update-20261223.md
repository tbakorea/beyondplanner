# Free opening and safe automatic updates

Scope: Free only. Dashboard, account APIs, Supabase save/load paths, DeviceStore schema, journal and backup formats are unchanged. Free remains an explicitly authorized device-local edition.

## Launch

After the device store opens, start the existing muted inline brand film in parallel with app loading. Finish on ended/error/autoplay rejection, a 4-second bound, or a 44px skip button. Respect reduced motion. A storage failure never unlocks an empty planner. Internal update reloads consume a one-shot UI context (maximum age 2 minutes) and skip the film.

## Update protocol

- Register the worker after initial readiness; check on registration, every 5 minutes, and foreground/online events (at most once per minute). Download only the static shell; never send planner records to a worker/server.
- Wait for a visible online unlocked writer with no editable focus, IME composition, pointer gesture, open dialog, undo notice or unsubmitted anniversary/header-search draft, and 3 seconds without interaction. Background clients never force navigation. Explicit-submit drafts are never silently converted to saved records.
- Save and await IndexedDB acknowledgement plus existing journal flush before requesting activation. Installation must have finished caching before this can occur. Initial worker claim does not trigger a reload.
- A controller change only marks a pending reload. Editing can continue and postpones navigation. Save again, persist the selected view/date/panel and optional memo/search context using the existing preference transaction, and flush again. Any interaction during either await invalidates the attempt.
- Only after the final synchronous safety check, shield old-page input and reload. No awaited gap exists between that check and the shield. A 7-second fallback releases the shield if navigation fails. The worker bounds network-first navigation at 2.5 seconds before using its cached shell. Retain two previous static caches for old clients.
- Failed storage retains the existing pending journal and recoverable backup; never claim saved or reload on error. Recovery clears the normal store error, allowing the next safe automatic attempt. A manual retry is shown only for a storage error.

Already running legacy JavaScript cannot acquire these guards without a new document load. Those users must close and reopen once; their existing IndexedDB records remain. New code handles subsequent worker updates automatically. An offline device continues using its installed version until connected. Permanent browser-data deletion remains outside this mechanism; file backup remains available.

Lifecycle references: [MDN skipWaiting](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerGlobalScope/skipWaiting), [MDN controllerchange](https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/controllerchange_event), [web.dev lifecycle](https://web.dev/articles/service-worker-lifecycle). Activation and safe document replacement are deliberately separate steps.

## Verification

Browser coverage includes actual video advancement, skip/reduced motion/media failure, IME and focused edits, a new edit racing an in-flight commit, failed transactions with pending backup recovery, an unsaved repeat dialog, selected future-date restoration, existing offline/restart/backup/single-writer checks, and the nine existing device/layout profiles. Production asset hashes and the unchanged paid assets are checked separately after promotion. Automated WebKit is evidence for browser behavior, not a claim of physical iPhone/PWA testing.
