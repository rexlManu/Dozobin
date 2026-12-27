---
name: Dōzobin
description: Quiet night workspace for sharing files, text and Transfer Sessions.
colors:
  ground: "#0b0a12"
  ink: "#f5f1ff"
  ink-muted: "#a8a1c2"
  panel: "#13111d"
  panel-raised: "#1b1829"
  panel-hover: "#262238"
  night: "#120f2c"
  line: "#282439"
  line-strong: "#48405f"
  sakura: "#ffb3c7"
  sakura-ink: "#3a0f1f"
  lavender: "#b9a8ff"
  lamplight: "#ffd98a"
  lamplight-ink: "#2a1c08"
  mint: "#9fe3cf"
  coral: "#ff8b7b"
typography:
  display:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: 1.25
  headline:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 700
  body:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: 1.55
  label:
    fontFamily: "Zen Maru Gothic, ui-rounded, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
  mono:
    fontFamily: "Fragment Mono, ui-monospace, monospace"
    fontSize: "14px"
    fontWeight: 400
rounded:
  small: "6px"
  control: "10px"
  block: "14px"
  panel: "18px"
spacing:
  gutter-phone: "16px"
  gutter: "28px"
  card-padding: "24px"
components:
  button-primary:
    backgroundColor: "{colors.sakura}"
    textColor: "{colors.sakura-ink}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "40px"
  button-soft:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
  chip-pressed:
    backgroundColor: "rgb(185 168 255 / 0.12)"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
  card:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "{spacing.card-padding}"
  input:
    backgroundColor: "{colors.panel-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "40px"
---

# Design System: Dōzobin

## Overview

**North star: "Yoru", a quiet room at night.** The tool comes first. The world (painted sky, city, Dozo the parcel) greets people when they arrive and then steps back.

Four rules decide most questions:

1. **The sky is for arriving.** Send, the Transfer lobby, sign-in, the installer, and locked, expired or missing shares show the painted night (`AppShell scene`). Library, share pages, Transfer Sessions, Settings, Administration and legal pages sit on the plain ground.
2. **One color, one meaning.** See Colors. A color without that meaning is a bug.
3. **One panel, many rows.** A list is one panel split by hairlines, never a stack of floating cards.
4. **Say it once.** No greeting, no speech bubble, no subtitle that repeats the title.

## Colors

Tokens live in `resources/css/app.css` and map to Tailwind.

- **Ground** `bg-background`: the page.
- **Panel** `bg-card`: panels. **Raised** `bg-sunken`: inputs, tracks, blocks and icon tiles inside a panel.
- **Sakura** `primary`: the one main action on a screen. Never a status, never decoration.
- **Lavender** `lavender`: selected, focused or live. Selected is always `bg-lavender-soft text-foreground`, plus `border-lavender/60` when the control has a border. Meters and progress fill with lavender.
- **Lamplight** `lamp`: time running out, warnings, things that wait for an admin.
- **Mint** `mint`: delivered, clean, active.
- **Coral** `destructive`: delete, errors, blocked, full.
- Icon tiles are neutral (`bg-sunken text-muted-foreground`). A file type is told by its icon, not by a color.

Status never relies on color alone: every colored state also has a word.

## Typography

Zen Maru Gothic 500 for text and 700 for headings, names and anything you press. Fragment Mono only for URLs, Access Codes, tokens, code and Paste bodies.

Steps: 12, 13, 14, 15 (body), 17, 18, 20, 22, 24, and `.page-title` (26px on a phone, 30px from `sm`). Every page title uses `.page-title`; section headings are 18px, card titles 17px. Metadata labels use `.label-meta`. The Access Code renders split 4 + 4.

## Layout

- One rail (`.rail`, 72rem) for header, page and footer, so the wordmark, the title and the content share a left edge.
- `AppShell head` holds the title block, with no fixed height. The body follows 24px below. `AppShell` owns the space above the title and before the footer; pages add none.
- Settings and Administration: title, underlined tabs (`components/section-nav.tsx`), then content. Forms are at most 52rem wide, tables use the full rail.
- Send: one panel. The drop zone or the text editor on the left, the options for the link on the right.
- Lists are tables on desktop and two-line rows on a phone.
- Every page ends with a one-line footer. A page with the sky has the city (130px, 180px from `sm`) above it.
- Phones get a bottom nav; everything works at 390px with no sideways scroll.

## Shape and depth

- Radii: `rounded-sm` 6px for tags and segment thumbs, `rounded-md` 10px for controls and icon tiles, `rounded-lg` 14px for blocks inside a panel, `rounded-xl` 18px for panels. No arbitrary radii. Full round only for avatars, meters and counters.
- Borders are 1px. Depth comes from panel shades. Only things that float (menus, dialogs, toasts) cast a shadow.

## Components

- **Button**: flat, no lift. `default` is sakura, `outline` the normal secondary action, `ghost` for quiet and icon actions.
- **Chips** (`components/chips.tsx`), **segments** and **tabs** share the selected style above.
- **Fields**: 40px tall, raised fill, 1px border, lavender border and ring on focus.
- **Tables** (`components/data-table.tsx`): head, rows and selection bar in one panel. Hover tints the row.
- **Tag** (`components/admin-layout.tsx`): tinted fill with a word. Use it for a state, not for plain facts such as a role.
- **Dozo** (`components/dozo.tsx`): the wordmark, empty states, locked or expired states, and device avatars in a Transfer Session. Nowhere else, and never larger than 84px.
- **Night sky** (`components/night-sky.tsx`): still WebP images with a dark veil, so text wins over stars. The art is drawn by `lib/night-paint.ts`; after changing it, run `resources/images/night/render.mjs`.

## Motion

State changes fade in 150ms. New rows fade up once (`.dz-pop`). Nothing bounces, nothing loops.

## Copy

Short and direct. No em dashes. A description earns its place only if it says something the title and the controls do not.
