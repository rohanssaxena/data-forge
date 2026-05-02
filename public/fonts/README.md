# GT America Trial fonts

Drop the following files into this folder. The app references them via
`@font-face` declarations in `app/globals.css`.

Expected file names (case-sensitive):

## GT America Trial (sans)

- `GT-America-Standard-Regular-Trial.woff2` (or `.otf`)
- `GT-America-Standard-Medium-Trial.woff2` (or `.otf`)
- `GT-America-Standard-Bold-Trial.woff2` (or `.otf`)

## GT America Mono Trial

- `GT-America-Mono-Regular-Trial.woff2` (or `.otf`)
- `GT-America-Mono-Medium-Trial.woff2` (or `.otf`)
- `GT-America-Mono-Bold-Trial.woff2` (or `.otf`)

Both `.woff2` and `.otf` are accepted — the `@font-face` rules list both.
If your filenames differ (e.g. the Standard family is named `Regular` without
the Standard prefix), rename them to match or adjust `app/globals.css`.

Fonts are loaded with `font-display: swap`, so the UI falls back to system
fonts until the real files arrive.
