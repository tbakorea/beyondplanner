# Two-white screen design — 2026-12-12

User request: clean up the planner using the supplied
[Instagram reference](https://www.instagram.com/reel/Dgo9JOAAAqr/) and commit/push.
Work started at 2026-12-12 13:10 KST. Product baseline: `79dc39a`.

## Reference inspected

The ordinary web viewer and local browser were unavailable for the reel.
Its public Instagram page and embed supplied the original media without a
login. The 47.39s, 720×1280 clip was inspected through Video Understanding at
ten timestamps across 0–45s. Audio was not used or described.

Around 10s it identifies #FFFFFF for the canvas and #F5F5F7 for content blocks.
At 25–35s it compares border-heavy white-on-white surfaces with tonal separation
and slightly softened black text. This implementation applies that principle;
it does not copy the creator's footage, Apple logo, or other reference assets.

## Bounded visual change

- White screen canvas and #F5F5F7 section cards replace layered cream gradients.
  Body text uses #1D1D1F; secondary text uses #636369.
- Main panels, section titles and navigation use flat surfaces. Floating menus
  retain a restrained shadow so they remain distinct from the workspace.
- Task and schedule dividers are neutral and quieter. Inputs remain readable;
  checkboxes have a darker neutral outline, and keyboard focus stays visible.
- Active navigation and selected memo rows keep distinct forest accents.
  Red completion marks, current time, semantic labels and save-clock states remain.
- The wide classic header gives the existing brand enough room; phone branding
  is smaller instead of clipping the name. The duplicate Money pseudo-label is
  removed while the actual button label and mobile More entry remain.
- The additive `planner-app` root ID scopes the final visual layer above the
  existing mode overrides. Screen-only styling leaves print media unchanged.
  The CSS query version and browser theme color are updated in HTML.

No planner JavaScript, API, Supabase schema, auth, account record or task lifecycle
is changed. Existing workspace layout and control sizes remain, apart from the
wide header's column allocation and brand typography. The v6 opening assets,
data-ready exit, save-clock artwork and animations are not modified. No new
font, image, JavaScript dependency or network request is added for this design.

## Validation

Before/after screenshots use the same isolated fixture, not a user's account.
Phone 390/430, tablet 768, desktop 1366 and compact CEO 900 viewports were
inspected, along with desktop Memo, Month, Money and Settings. These are browser
emulations, not physical-device testing. Existing narrow classic/CEO workspaces
retain their original sizing and expansion controls.

The initial local journey run passed 30 cases, with nine intentional profile
skips; 19 JS regression suites and 23 Python tests also passed. Existing tests
are reused rather than adding assertions that merely repeat CSS declarations.
Full browser CI, final screenshots, performance comparison and deployment
evidence are recorded in the release follow-up after validation.
