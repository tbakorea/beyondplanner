# Balanced BEYOND PLANNER opening — 2026-12-13

User request: refine the opening following discussion of its small PLANNER line
and English naming. Work started 14:11 KST. Baseline `80aa875`. Retain the
BEYOND PLANNER name; none of the exploratory replacement names was selected.
This continues the previously authorized opening-design and commit/push work,
outside the Sunday roadmap stages. It does not execute step 4 ahead of schedule.

## Visual change

V7 replaces the small subtitle with a balanced two-line wordmark. BEYOND changes
from 154 to 136 design units; PLANNER grows from 31 to 108 (about 3.48×), moving
from 20% to 79% of the first line's font size. PLANNER tracking reduces 17→7 and
its opacity becomes 1. Its baseline and the title baseline are repositioned;
the hands move 20 design units upward to retain clearance through the sweep.
Keep the dark green canvas, light/gold clockwise hands and final red check.

The original and final clips were inspected at eight timestamps from 0 to 2.8s,
plus the final candidate at 3.1s. Both have no audio track. The final poster and
phone/desktop/landscape browser screenshots are inspected separately. Source
inspection and the unchanged opening tests protect the original 3.2s, 60fps,
1280×720 H.264, silent inline playback, natural ending, reduced-motion poster,
blocked-video fallback and immediate exit when canonical data is ready.
There is no mandatory opening wait and no new runtime request.

Movie bitrate changes 800,000→760,000 while keeping resolution/frame rate.
V7 MP4 is 323,334 bytes and its matching first-frame JPEG is 70,599 bytes.
Their combined 393,933 bytes are 2,738 bytes below v6's 396,671. The poster alone
is 8,803 bytes larger, so total size alone is not treated as startup evidence.
The MP4 has `ftyp`, `moov`, then `mdat`, preserving progressive playback.
Old versioned files remain available.

## Verification boundary

The five existing opening tests pass unchanged in seven local browser profiles:
phone 390/430, iPad portrait, Chrome desktop, Mac WebKit, phone landscape and
iPad landscape — **35/35 passed**. They exercise real media playback, natural
final hold, immediate entry, blocked media, reduced motion and a fixture save.
These are browser emulations, not physical-device or live-account tests.

Only the renderer, new versioned media and HTML media URLs change in the product.
App/data JS, both CSS files, optional export module, state/auth APIs and DB
remain byte-identical to the baseline. The accepted v6 media is retained for
older clients. Paired startup measurements, full CI, Preview access and
read-only production evidence follow after validation; none is presumed here.
