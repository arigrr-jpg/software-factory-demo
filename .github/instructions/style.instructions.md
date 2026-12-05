---
description: 'Tailwind CSS v4 styling patterns and BKT Bank theme guidelines'
applyTo: '**/*.{astro,css}'
---

# Tailwind CSS Instructions

## Tailwind CSS v4 Configuration

This project uses Tailwind CSS v4.1.14 via the `@tailwindcss/vite` plugin.

### Global CSS Setup

- Import Tailwind in `global.css`: `@import "tailwindcss";`
- No separate `tailwind.config.js` file is used
- Configuration is handled through the Vite plugin

## Theme (BKT Bank)

Light by default, with a dark mode. Sober and close to the current Bankinter web: white and greys, with orange as the only accent. Colours come from the tokens in `src/styles/global.css`.

### Color Palette

- Page `#f5f6fa`, surfaces white with a `#d0d5e2` border: use the `.surface` class. No gradients, glows, blur or noise textures.
- Text: `text-white` / `text-slate-*` (remapped to `#191b1c` and the `#5f6a83` blue-grey in light mode).
- Accent: **orange** only. Fills use `orange-500` (`#ff821c`) with `text-ink-950` on top; orange text uses `text-orange-400` (`#bd4313` in light mode, AA on white).
- Savings accounts use teal (`bg-teal-500/10 text-teal-300`, `#0f6b67` in light mode), after Bankinter's turquoise.
- Buttons: primary `bg-orange-500 text-ink-950 hover:bg-orange-600`; secondary `border border-white/20 hover:border-orange-500`. Inputs: `border-white/20`, focus `border-orange-500` + `ring-orange-500/25`. Never darken orange behind dark text.
- Green and red only for meaning (income, blocked card), never as decoration. Category chips are neutral; charts use the oranges and greys in `src/lib/categories.ts`.
- No real bank logos or brand names anywhere

### Typography

- Font: **Asap** (OFL), the closest free match to BankinterSans, self-hosted through `@fontsource-variable/asap` (imported in `Layout.astro`, `--font-sans` in `global.css`). Bankinter's own fonts are proprietary: never copy them into the repo.

### Light / Dark Mode

- The mode is the `dark` class on `<html>`: an inline script in `Layout.astro` sets it before paint, `theme-toggle` in `AppNav.astro` switches it, and the choice is stored in `localStorage`.
- `global.css` remaps the `ink-*`, `slate-*` and `white` tokens for light mode. A surface that must stay dark in light mode gets `.on-dark`.
- Run the axe checks in both modes.

### Responsive Design

- Use responsive prefixes: `sm:`, `md:`, `lg:`, `xl:`
- Mobile-first approach
- Ensure readability on all screen sizes

## Utility Classes

- Prefer utility classes over custom CSS when possible
- Use semantic grouping: layout, spacing, colors, typography
- Keep utility combinations readable and maintainable

## Modern UI Patterns

- Rounded corners: `rounded-lg`, `rounded-xl`, `rounded-2xl`
- Smooth transitions: `transition-all duration-200 ease-in-out`
- Depth from borders, not shadows (at most `shadow-sm`)
- Focus states for accessibility: `focus:ring-2 focus:ring-orange-500`
