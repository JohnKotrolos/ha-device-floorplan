# Frontend sources

The two files Home Assistant loads (`custom_components/device_floorplan/frontend/device-floorplan-card.js`
and `device-floorplan-panel.js`) are joined from these parts, in file-name order:

- `src/card/`: the card, its Card Editor and the chip card.
- `src/panel/`: the Floorplan Editor.

Edit the parts, then run `node tools/build.mjs`. The joined files are committed, so HACS installs work
without a build. CI runs `node tools/build.mjs --check` and fails when a joined file is out of date.

A class is split as its core file (`class X { … }`) followed by parts that add methods with
`Object.assign(X.prototype, { … })`.

## Translations (0.14, L1: the card)

Texts the card shows are written as `dfT("key")` / `dfT("key", { n })`, with the words in `src/i18n/<lang>.json`
(`en.json` is the source; `el.json` Greek, `de.json` German). The language is each user's Home Assistant language;
a text missing in a language falls back to English. Plural strings use forms supported by `Intl.PluralRules` for
that language. The `other` form is required; if another form is missing, the card falls back to `other`.
`tools/build.mjs` joins `src/i18n` into each bundle that uses `dfT(`. `node tools/i18n.mjs` checks exact keys,
supported plural forms, value types, and placeholders against the matching English form. Locale-only forms use English `other`.

To start a locale, copy `en.json` to `<lang>.json` (the Home Assistant language code) and translate its values.
To synchronize an existing locale with the English source, run:

```bash
node tools/i18n-sync.mjs uk
node tools/i18n-sync.mjs
```

Pass a language code such as `uk` to sync one file. Omit it to sync every locale except `en.json`.

The sync script puts keys in the same order as `en.json`, preserves values for existing keys, adds missing keys with
their English source values, and removes keys that no longer exist in English. Translate any English values it adds.
It does not rewrite existing translations when English wording or placeholders change. After syncing, run
`node tools/i18n.mjs` to check key sets, plural forms, value types, and placeholders across all locales.
