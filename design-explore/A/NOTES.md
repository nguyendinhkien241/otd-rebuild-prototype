# Direction A: Calm Green

## What was asked

> Reading this as: internal case-management tool for law-office staff who work all day in lists and forms, with a calm, professional language, leaning toward Tailwind v4 + React Aria with a quiet neutral system and one deep-green accent.

The colour, font, size, corner and border choices below were handed to me with the direction. I kept them and built them into tokens.

## What the taste skill (design-taste-frontend) says, quoted

- §0.B: *"Before any code, state in one line: Reading this as: ..."* The direction above is that line.
- §1.A dial table: *"trust-first / public-sector / regulated / accessibility-critical | 3-4 | 2-3 | 4-5"*. VISUAL_DENSITY ≈ 4 matches; MOTION is set to 2 (hover, press and overlay fade only).
- §4.2: *"Max 1 accent color. Saturation < 80% by default."* *"COLOR CONSISTENCY LOCK ... pick one accent, lock it."*
- §4.4: *"Use cards ONLY when elevation communicates real hierarchy. Otherwise group with border-t, divide-y, or negative space."* *"When a shadow is used, tint it to the background hue."* *"SHAPE CONSISTENCY LOCK ... Pick ONE corner-radius scale."*
- §4.5: *"BUTTON CONTRAST CHECK ... WCAG AA min (4.5:1)"*, *"FORM CONTRAST CHECK ... placeholders, focus rings, labels all pass WCAG AA"*, *"Empty States: Beautifully composed; indicate how to populate."*, *"Tactile Feedback: On :active, use -translate-y-[1px]"*.
- §4.6: *"Label ABOVE input ... Error text BELOW input."* *"No placeholder-as-label. Ever."*
- §9.F / §9.G: no decorative status dots, the middle dot is rationed, *"Em-dash (—) is COMPLETELY banned."*
- §13: *"This skill is NOT for: Dashboards / dense product UI / admin panels ... Data tables ... Multi-step forms."* So I only took its colour, contrast, shape, state and copy rules. The landing-page rules (hero, bento, imagery, marquee, motion choreography) do not apply.

## What I chose

| Topic | Choice |
|---|---|
| Colour | Page `#f6f8fa`, surfaces white. One slate family for text: ink `#142033`, ink-soft `#364357`, ink-muted `#5d697a` (5.6:1), placeholder `#6b7685` (4.6:1). Lines: `#e3e8ee` for surface outlines, `#edf1f5` between rows, `#8a96a6` for input borders (3:1). Accent: deep green `#1e7a3c` (white text 5.4:1), hover `#17663a`, pressed `#125430`, soft `#e8f3ec` for the selected nav item and count pills. Focus ring uses the accent. Status: success green-soft, warning amber `#fdf5e3`/`#7a4d00`, danger red-orange `#c2410c` (5.2:1). Danger marks Balance Owing > 0, errors and the danger buttons. Logo red appears only in the logo image. |
| Font | IBM Plex Sans 400/500/600 via `next/font/google`, for every string. `tabular-nums` on money, dates, File # and POT #. |
| Size and density | Body 15/24, field label 14, meta and table header 13, section heading 17, dialog title and summary values 20, page title 24. Table rows 44px (56px for two-line ticket rows), buttons and inputs 40px. Page gutter 32px, 24px between blocks. |
| Corners | One 8px scale (`--radius-ui`) for buttons, inputs, surfaces, menus and dialogs. 6px (`--radius-inner`) only for items inside an 8px overlay or the sidebar. Badges and count pills are full pills. The 18px checkbox uses 4px, because 8px would make it look round. |
| Borders and elevation | A single hairline outline per surface, never a box inside a box. Inside a surface, grouping uses headings and whitespace; tables have only horizontal row rules. The summary strip is one surface split by soft vertical rules. Shadows appear only on popovers, menus, dialogs and the toast, tinted with the slate ink. |
| Motion | 150ms colour transitions, 1px press translate, 160ms fade/rise on overlays, sliding tab indicator. All of it is cut to 1ms under `prefers-reduced-motion`. |

## Why

- The green links the interface to the logo without the red the user rejected. Darkened to `#1e7a3c`, it passes AA with white text on the primary button and AA as link text (7:1 for `accent-ink`).
- Staff spend the whole day here. A cool off-white page, 15px Plex and 44px rows keep the contrast soft and the rhythm open, which fixes the "13px, 30px rows, cramped" complaint. Plex is a sober humanist sans, built for interfaces, and its tabular figures line up money columns.
- With few borders and no nested frames, each page reads as: header, one strip, one or two surfaces. The four pages share one shell, one header pattern (way back above the title, status badge beside it, one primary button at the far right, overflow menu just before it) and one summary-strip style.
- Red-orange is kept for values that need attention (Balance Owing > 0, errors), so the eye goes to money owed rather than to buttons.

## Flow

- List: clicking a row, the File # link or "Open Case" in the ⋯ menu opens `/cases/<id>`. Rows have a green-tinted hover and a pointer cursor. "Create Case" pushes `?dialog=cases-create`; closing (Esc, ×, Cancel) replaces the URL with `/cases`.
- Overview: breadcrumb "Cases › File #…" above the title. Edit is the only primary button. "+ New Ticket" and "New Court Date" are the two secondary buttons; everything else sits in the ⋯ menu, grouped as View / Documents / Related, with Close File (or Reopen) last. "Court History", "Financial" and "Tasks" in the menu switch to the matching tab.
- Close File / Reopen open a confirmation (MSG_CASE_C08 / C09). Confirming flips the status in page state, shows the Closed banner (MSG_CASE_E04), hides "+ New Ticket" and shows a toast.
- Create Case: the save button runs the client checks. Missing required fields go in a banner (MSG_GLOBAL_E13 plus the list) and get red outlines; VAL-CASE-03 and VAL-CASE-04 show inline (MSG_CASE_E10, MSG_CASE_E11). A valid save shows the toast "Case created / File #… assigned." and closes the dialog.
