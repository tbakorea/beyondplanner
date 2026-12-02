# Clockwise hands, then a red check — 2026-12-02

The user refined the v5 opening: calmer clockwise movement in the earlier
light/gold palette, changing into a red check only at the end. V6 keeps two bold
hands and the clean background without restoring the realistic dial or ticks.

The long hand makes one clockwise revolution during the first 2.45 seconds;
the short hand sweeps 165 degrees in the same direction. A gentle speed curve
replaces the fast, front-loaded counter-rotation. During the next 0.6 seconds,
both settle another 15 degrees clockwise, shift into the check position and
blend to red. The last 0.15 seconds hold the completed red check. The poster
matches the light/gold first frame, avoiding a red flash before playback.

The existing once-only playback, silent 3.2-second H.264 format, 1280×720 at
60fps, immediate data-ready exit, media fallback and reduced-motion behavior
remain in place. No viewing delay is added. Runtime JavaScript, CSS and database
paths are byte-identical to `aef2df2`; the HTML only selects the v6 media URLs.
Previous versioned assets remain available to existing clients.
The movie is 334,875 bytes and the matching first-frame poster is 61,796 bytes
(5,569 bytes more combined than v5). The MP4 metadata precedes its media data
for progressive playback; no additional request is introduced.

Validation uses the unchanged opening browser suite in seven local emulated
profiles: both phone sizes, iPad portrait, Chrome, Mac WebKit, phone landscape
and iPad landscape. Coverage includes real autoplay/progress, final-frame hold,
immediate data-ready exit, blocked media, reduced motion and an isolated-fixture
save. Decoded frames verify the clockwise sweep and late color transition.
These checks do not claim physical-device tests or a fresh startup benchmark.
All 35 unchanged cases passed with the final movie and first-frame poster.
The phone playback and iPad final-check screenshots were also inspected for
readability and clipping, alongside six decoded movie frames.

This user-requested refinement updates the accepted opening design outside the
five-week upgrade schedule; steps 2–5 keep their planned dates and scope.
