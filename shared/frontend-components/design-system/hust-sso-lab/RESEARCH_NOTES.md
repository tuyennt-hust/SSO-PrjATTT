# UI/UX Pro Max Research Notes — HUST SSO Lab (Task 03A)

- **Command executed:** `python search.py "university research lab academic portal" --design-system --persist --tokens css/dtcg --density 6 --variance 3 --motion 3 -p "HUST SSO Lab" --output-dir "D:\ATTT\HUST-SSO-TV2\shared\frontend-components"`
- **Domain queries executed:**
  - `product`: `"educational"` → returned *Educational App* & *Museum/Gallery (Minimalism & Swiss Style)*.
  - `style`: `"minimal clean editorial institutional"` → returned *Minimalism & Swiss Style* (`minimalism-and-swiss-style`).
  - `typography`: `"vietnamese clean editorial readable academic"` → returned *Vietnamese Friendly* (`Be Vietnam Pro` + `Noto Sans`), *Academic/Research* (`Crimson Pro` + `Atkinson Hyperlegible`), *News Editorial* (`Newsreader` + `Roboto`).
  - `color`: `"education university"` → returned *Research Lab / University Department* (`#1E3A5F` institutional navy, `#F8FAFC`, `#0F172A`, `#CBD5E1`, `#DC2626`).
  - `ux`: `"keyboard focus accessible error validation"` → returned *Compact Control Semantics*, *Focusable Error Summary*, *Focus States*.
  - `stack`: `"react accessible component design system"` (`--stack react`) → returned `@testing-library/react` role/label queries, measured `React.memo`, rules of hooks.
- **Adaptation Rationale (Waseda × Keio × HUST):**
  1. Kept *Minimalism & Swiss Style* structure, visible focus rings, no emoji icons, and reduced-motion discipline.
  2. Replaced cold `#F8FAFC` background with warm academic paper `#FAF9F6` and introduced Waseda/HUST crimson (`#8F1D2C`) alongside Keio navy (`#1E3A5F`) so each of the 4 apps carries a distinct yet harmonious academic accent.
  3. Selected `Be Vietnam Pro` + `Newsreader` + `JetBrains Mono` bundled via `@fontsource/*` so Vietnamese diacritics render crisply offline in the local HTTPS lab.
