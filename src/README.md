# Frontend source and build

Home Assistant loads two generated ES module bundles:

- `custom_components/device_floorplan/frontend/device-floorplan-card.js`
- `custom_components/device_floorplan/frontend/device-floorplan-panel.js`

The source modules live under `src/`:

- `src/card/` contains the floorplan card, its editor, and the mobile card. Its entry point is `src/card/index.js`.
- `src/panel/` contains the Floorplan Editor. Its entry point is `src/panel/index.js`.
- `src/shared/` contains helpers used by both bundles.
- `src/i18n/` contains translation helpers and locale files.

Source files use ES modules. Import shared declarations explicitly from their source modules; do not rely on file-name order or on declarations leaking between files. When adding a card or panel module, add it to the corresponding `index.js` entry point. If another module uses one of its declarations, import that name directly.

Some classes are split between a core class declaration and modules that add methods with `Object.assign(Class.prototype, { … })`.

## Build

Run the build after changing frontend modules or translations:

```sh
npm run build
```

esbuild bundles each entry point into the existing card and panel filenames. The generated bundles are committed so HACS installs do not need Node.js or a build step. `src/i18n/data.js` is also generated from the locale JSON files; do not edit it by hand.

Check that imports resolve and generated files are current without writing them:

```sh
npm run build:check
```

This compiles both bundles, so an unresolved module import or another bundling error fails the check. It also detects stale bundles and translation data.

## Translations

Card text is read with `dfT("key")` or `dfT("key", { n })`. Locale files live in `src/i18n/<lang>.json`; `en.json` is the source language. The card uses the user's Home Assistant language and falls back to English for missing translations.

Plural strings use the forms supported by `Intl.PluralRules` for that language. The `other` form is required; when a selected form is missing, the card falls back to `other`. Keep placeholders such as `{n}` when translating. The validator compares placeholders to the corresponding English plural form when one exists, and otherwise to English `other`.

The build gathers all locale JSON files into the generated `src/i18n/data.js` module and bundles that data where the translation helper is used. Run the locale validator with:

```sh
node tools/i18n.mjs
```

It checks translation keys, supported plural forms, value types, and placeholders. For a new language, add a JSON file using the Home Assistant language code, then run the validator and build.

To synchronize one locale with the English source, run:

```sh
node tools/i18n-sync.mjs uk
```

Omit the language code to synchronize every locale except `en.json`:

```sh
node tools/i18n-sync.mjs
```

The sync script puts keys in the same order as `en.json`, preserves existing values, adds missing keys with their English source values, and removes keys that no longer exist in English. Translate any English values it adds. It does not rewrite existing translations when English wording or placeholders change. After syncing, run `node tools/i18n.mjs` to validate the locale files.

For unit-test structure and commands, see [`test/README.md`](../test/README.md).
