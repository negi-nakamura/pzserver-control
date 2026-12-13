---
name: pzserver-control
description: Direct dark server controls with neutral surfaces and blue actions.
colors:
  background: "oklch(0.145 0 0)"
  foreground: "oklch(0.985 0 0)"
  card: "oklch(0.205 0 0)"
  popover: "oklch(0.205 0 0)"
  primary: "oklch(0.424 0.199 265.638)"
  primary-foreground: "oklch(0.97 0.014 254.604)"
  secondary: "oklch(0.274 0.006 286.033)"
  muted: "oklch(0.269 0 0)"
  muted-foreground: "oklch(0.708 0 0)"
  accent: "oklch(0.269 0 0)"
  destructive: "oklch(0.704 0.191 22.216)"
  border: "oklch(1 0 0 / 10%)"
  input: "oklch(1 0 0 / 15%)"
  ring: "oklch(0.556 0 0)"
  focus-blue: "#60a5fa"
  running-text: "#dbeafe"
  status-text: "#d4d4d4"
  status-background: "#171717"
  starting-border: "#525252"
  stopped-border: "#404040"
typography:
  headline:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.333333
  title:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.428571
  body:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.428571
  action:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.333333
  field:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  log:
    fontFamily: "Geist Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 2
rounded:
  none: "0px"
spacing:
  tight: "8px"
  control-gap: "12px"
  panel: "16px"
  mobile-gutter: "20px"
  section: "24px"
  major: "32px"
  desktop-vertical: "40px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    typography: "{typography.action}"
    rounded: "{rounded.none}"
    height: "48px"
  button-outline:
    backgroundColor: "oklch(1 0 0 / 4.5%)"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    height: "48px"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    height: "44px"
  button-ghost:
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
    height: "44px"
  input:
    backgroundColor: "oklch(1 0 0 / 4.5%)"
    textColor: "{colors.foreground}"
    typography: "{typography.field}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
    height: "48px"
  status-running:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.running-text}"
    rounded: "{rounded.none}"
    padding: "4px 8px"
  log-panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.none}"
---

# Design System: pzserver-control

## Overview

Neutral dark surfaces, blue actions, and square geometry keep server operation direct. Oxanium carries the interface; Geist Mono distinguishes server output.

Copy identifies controls, states, errors, and necessary confirmations. The login surface contains only labelled username and password fields and the Login button; it has no visible heading, header, icon, slogan, or footer.

**Key Characteristics:**
- Dark-only neutral surfaces without a green tint.
- Blue primary actions and visible keyboard focus.
- Zero border radius on all elements.
- Concise copy and bounded machine output.

## Colors

### Primary

Blue primary carries Login, Run server, confirmation actions, and the running badge. Its pale foreground provides button text. The brighter focus-blue is used for keyboard outlines and editable-field carets.

### Neutral

Background, card, and popover use neutral charcoal. Foreground is near-white; muted-foreground is grey supporting text. Secondary has the preset's subtle neutral violet chroma. White alpha borders separate sections and fields without a green cast. Starting and stopped badges use neutral grey text and dark surfaces. Destructive is reserved for errors; log errors and agent lines additionally use the source's red-300 and blue-300 treatments.

**The State Has Words Rule.** State color always accompanies readable state text.

## Typography

Oxanium with sans-serif fallback is the interface family. Geist Mono with monospace fallback is reserved for logs. Dashboard headings use the headline role; section headings use title. Action labels use 12px medium text, supporting copy uses 14px, and editable product fields override the compact library default with 16px text. Logs use 12px text with 24px leading.

The applied preset is b1Zh6vFgW, with base-lyra styling, neutral base, blue primary, Oxanium, and Tabler icons. Dashboard controls use Tabler outline icons; login has no icons.

## Layout

Use the observed four-pixel rhythm. Login is centered in the viewport with a 384px maximum form width, 20px horizontal gutters, and 40px vertical padding. Its labels and fields have 8px gaps; form groups have 20px gaps.

The dashboard has a 1152px maximum width, 20px mobile gutters, and 32px gutters from 640px. Vertical padding grows from 32px to 40px there. It stacks at 360px and changes at 1024px to a 280px control column, a flexible log column, and a 32px gap. The log viewport is 320px high, increasing to 480px from 640px. Keep flex/grid children shrinkable.

**The Contained Output Rule.** Long log lines scroll inside their viewport without widening the page.

## Elevation & Depth

Sections use thin borders and neutral tonal layering without card shadows. Confirmation dialogs use a popover surface, subtle outline, and dimmed, blurred backdrop. Focus has a blue outline (2px, 3px offset); shadcn controls also use a thin neutral focus ring. Dialog states retain short 100ms fade/scale transitions. Reduced-motion preference suppresses animations and transitions.

## Shapes

**The Square Geometry Rule.** All elements, including badges, dialogs, controls, and pseudo-elements, have zero border radius.

The root radius token is zero and the global selector enforces square corners even when component utilities specify another radius. Use 1px borders for fields, panels, and dividers.

## Components

### Buttons

Primary buttons use blue fill and pale text. Outline buttons carry stop/restart and message actions; secondary buttons carry supporting commands. Ghost buttons carry quiet utilities. Product surfaces override compact defaults with 44–48px heights. Hover reduces primary fill opacity or brightens neutral surfaces. Pressed buttons shift down 1px. Disabled controls halve opacity and block interaction.

### Inputs / Fields

Visible labels sit above square, bordered fields. Fields use a translucent neutral fill, blue caret, and 16px editable text. Login fields are 48px high and broadcast is 44px. Keyboard focus adds the global outline and library ring; invalid fields use destructive treatment. Login has no placeholders or password-visibility icon.

### Chips

Status is a compact square badge with a state word. Running uses blue fill; starting/stopping and stopped/offline use neutral grey. It has no decorative dot.

### Cards / Containers

Logs use a bordered card shell and background-colored scroll viewport with 16px padding. The header identifies Logs and the follow-scroll control; the footer shows line count and Latest. Stale retained output is labelled Stale. Control sections use whitespace and dividers.

### Confirmation Dialogs

Stop/restart confirmations retain only the action question, necessary consequence text, Cancel, and save/action button. They inherit square geometry and the neutral/blue system. Confirmation buttons are at least 44px high.

## Do's and Don'ts

### Do:
- Do use the applied neutral/blue shadcn preset as the component baseline.
- Do preserve 44–48px controls on product surfaces.
- Do keep status words and actionable errors readable.
- Do honor reduced-motion preferences.

### Don't:
- Don't introduce green-tinted surfaces or a light theme.
- Don't add rounded corners.
- Don't add login branding, headings, icons, slogans, footers, or registration.
- Don't add dashboard side notes or decorative copy.
