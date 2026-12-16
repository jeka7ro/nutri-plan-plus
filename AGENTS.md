# Nutri Plan Plus – Agent Rules

Skills are in `.agents/skills/`. These rules are always on.

## 1. Karpathy guidelines (every code change)
- Think before coding: state assumptions, ask when something is ambiguous.
- Simplicity first: write the least code that solves the task, with nothing speculative.
- Surgical changes: every changed line must trace back to the request. Match the existing style.
- Goal-driven: define a verifiable success criterion, then loop until it is verified.

## 2. Visual design = Apple HIG (any UI work)
- Read the `apple-design` skill before touching UI. Its tokens are in `references/tokens.md`, its build rules in `references/web-build.md`.
- Use the system font stack (`-apple-system, BlinkMacSystemFont, "SF Pro Text", ...`) and the HIG type scale.
- Leave generous whitespace, keep hierarchy restrained, use one accent color, and support dark mode.
- Use translucent materials/blur only for chrome (nav and tab bars), never for content.
- Touch targets must be at least 44×44 px. Text contrast must be at least 4.5:1, or 3:1 for large text.
- Motion stays subtle and respects `prefers-reduced-motion`.

## 3. Web Interface Guidelines (`web-design-guidelines` skill)
- Inputs use a font-size of at least 16px on mobile, which prevents iOS auto-zoom.
- Flex and grid children holding text get `min-width: 0`. Text must never overflow in any of the 7 languages.
- Add `touch-action: manipulation` on controls and `overscroll-behavior: contain` in modals and sheets.
- Use `font-variant-numeric: tabular-nums` for prices, macros, weights, and numbers.
- Respect safe-area insets (`env(safe-area-inset-*)`), use visible `:focus-visible` rings, and use semantic HTML.

## 4. Verification before completion
- Never claim something is done without evidence (`verification-before-completion`).
- For UI changes, test with `webapp-testing`: a headless browser at widths 320, 375, 390, and 430 px. Open the modals and check `scrollWidth <= clientWidth` (no horizontal overflow).
- For bugs, use `systematic-debugging` / `diagnosing-bugs`: find the root cause before the fix.
