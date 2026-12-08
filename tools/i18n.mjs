// 0.14 (L1): validates translations against the English source and literal dfT("key") calls.
// Runtime-built keys (dfT(`chip.n_${x}`)) are listed for manual checking.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDirectory = fileURLToPath(new URL("..", import.meta.url));
const i18nDirectory = join(rootDirectory, "src", "i18n");
const sourceDirectories = ["card", "panel"];
const englishLanguageCode = "en";

/** @typedef {Record<string, string | Record<string, string>>} TranslationDictionary */

/**
 * Reads and parses a language file from the i18n directory.
 *
 * @param {string} languageCode - The language file name without its extension.
 * @returns {TranslationDictionary} The parsed translations.
 */
function loadTranslations(languageCode) {
  const path = join(i18nDirectory, `${languageCode}.json`);
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Finds literal translation keys referenced by the card and panel source files.
 *
 * @returns {Set<string>} The set of literal keys passed to dfT().
 */
function findUsedTranslationKeys() {
  const usedKeys = new Set();
  const keyPattern = /dfT\("([^"]+)"/g;

  for (const directory of sourceDirectories) {
    const directoryPath = join(rootDirectory, "src", directory);
    const sourceFiles = readdirSync(directoryPath).filter((file) => file.endsWith(".js"));

    for (const file of sourceFiles) {
      const source = readFileSync(join(directoryPath, file), "utf8");
      for (const match of source.matchAll(keyPattern)) usedKeys.add(match[1]);
    }
  }

  return usedKeys;
}

/**
 * Returns the own enumerable keys of a dictionary-like value.
 *
 * @param {object | null | undefined} value - The value to inspect.
 * @returns {string[]} The value's own keys, or an empty list.
 */
function getKeys(value) {
  return value == null ? [] : Object.keys(value);
}

/**
 * Checks whether a value is a non-null, non-array object used for plural forms.
 *
 * @param {unknown} value - The value to inspect.
 * @returns {boolean} True when the value is a plain plural-form object.
 */
function isPluralForms(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Extracts and sorts interpolation placeholders from a string.
 *
 * @param {string} value - The translated string.
 * @returns {string[]} The sorted placeholder names.
 */
function getPlaceholders(value) {
  return [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

/**
 * Compares a localized value with its English source, using English other as
 * the matching English category, or English other for locale-only categories.
 *
 * @param {string} key - The translation key or plural-form path.
 * @param {unknown} sourceValue - The English value.
 * @param {unknown} translatedValue - The localized value.
 * @param {Set<string>} allowedPluralForms - Plural categories supported by the locale.
 * @param {string[]} errors - The error list to append validation issues to.
 * @returns {void}
 */
function compareTranslationValue(key, sourceValue, translatedValue, allowedPluralForms, errors) {
  const sourceIsPlural = isPluralForms(sourceValue);
  const translationIsPlural = isPluralForms(translatedValue);
  const sourceIsArray = Array.isArray(sourceValue);
  const translationIsArray = Array.isArray(translatedValue);

  if (sourceIsPlural !== translationIsPlural || sourceIsArray !== translationIsArray || typeof sourceValue !== typeof translatedValue) {
    const expectedType = sourceIsPlural ? "plural forms" : sourceIsArray ? "array" : typeof sourceValue;
    const actualType = translationIsPlural ? "plural forms" : translationIsArray ? "array" : typeof translatedValue;
    errors.push(key + ": expected " + expectedType + ", got " + actualType);
    return;
  }

  if (!sourceIsPlural) {
    if (!sameValues(getPlaceholders(String(sourceValue)), getPlaceholders(String(translatedValue)))) {
      errors.push(key + ": placeholders differ");
    }
    return;
  }

  if (!Object.hasOwn(sourceValue, "other")) {
    errors.push(key + ": English source is missing required plural form other");
    return;
  }
  if (!Object.hasOwn(translatedValue, "other")) {
    errors.push(key + ": missing required plural form other");
  }

  for (const form of getKeys(translatedValue)) {
    if (!allowedPluralForms.has(form)) {
      errors.push(key + ": unsupported plural form " + form);
      continue;
    }
    const sourceForm = Object.hasOwn(sourceValue, form) ? sourceValue[form] : sourceValue.other;
    compareTranslationValue(key + "." + form, sourceForm, translatedValue[form], allowedPluralForms, errors);
  }
}

/**
 * Gets the plural categories supported by the language engine for a locale.
 *
 * @param {string} languageCode - The locale code from the language file name.
 * @param {string[]} errors - The error list to append an invalid locale issue to.
 * @returns {Set<string>} The locale's supported plural categories.
 */
function getAllowedPluralForms(languageCode, errors) {
  try {
    return new Set(new Intl.PluralRules(languageCode).resolvedOptions().pluralCategories);
  } catch (_error) {
    errors.push(languageCode + ": invalid locale for Intl.PluralRules");
    return new Set(["other"]);
  }
}

/**
 * Compares two values by their JSON representation.
 *
 * @param {unknown} first - The first value.
 * @param {unknown} second - The second value.
 * @returns {boolean} True when both values have the same JSON representation.
 */
function sameValues(first, second) {
  return JSON.stringify(first) === JSON.stringify(second);
}

/**
 * Validates a language's keys, locale-supported plural forms, value shapes and placeholders.
 *
 * @param {string} languageCode - The language being checked.
 * @param {TranslationDictionary} englishTranslations - The English source dictionary.
 * @returns {{ languageCode: string, translatedKeyCount: number, totalKeyCount: number, errors: string[] }} The validation report.
 */
function validateLanguage(languageCode, englishTranslations) {
  const translations = loadTranslations(languageCode);
  const englishKeys = getKeys(englishTranslations);
  const translatedKeys = getKeys(translations);
  const errors = [];
  const allowedPluralForms = getAllowedPluralForms(languageCode, errors);

  for (const key of englishKeys) {
    if (!Object.hasOwn(translations, key)) errors.push(`${key}: missing key`);
  }
  for (const key of translatedKeys) {
    if (!Object.hasOwn(englishTranslations, key)) errors.push(`${key}: extra key`);
  }
  for (const key of englishKeys) {
    if (Object.hasOwn(translations, key)) {
      compareTranslationValue(key, englishTranslations[key], translations[key], allowedPluralForms, errors);
    }
  }

  return {
    languageCode,
    translatedKeyCount: englishKeys.length - englishKeys.filter((key) => !Object.hasOwn(translations, key)).length,
    totalKeyCount: englishKeys.length,
    errors,
  };
}

/**
 * Prints a language validation report and its detailed errors.
 *
 * @param {{ languageCode: string, translatedKeyCount: number, totalKeyCount: number, errors: string[] }} report - The validation report.
 * @returns {void}
 */
function printLanguageReport(report) {
  const { languageCode, translatedKeyCount, totalKeyCount, errors } = report;
  const result = errors.length ? `${errors.length} error(s)` : "structure and placeholders match";
  console.log(`${languageCode}: ${translatedKeyCount}/${totalKeyCount} keys; ${result}`);
  for (const error of errors) console.error(`  ${languageCode}: ${error}`);
}

/**
 * Prints English keys that have no literal source reference, which may be built at runtime.
 *
 * @param {TranslationDictionary} englishTranslations - The English source dictionary.
 * @param {Set<string>} usedKeys - Literal translation keys found in source files.
 * @returns {void}
 */
function printUnusedEnglishKeys(englishTranslations, usedKeys) {
  const unusedKeys = getKeys(englishTranslations).filter((key) => !usedKeys.has(key));
  if (unusedKeys.length) {
    console.log(`en keys not found as dfT("…") (built at run time?): ${unusedKeys.join(", ")}`);
  }
}

/**
 * Runs translation validation and returns the process exit code.
 *
 * @returns {number} Zero when all checks pass; otherwise, one.
 */
function main() {
  const englishTranslations = loadTranslations(englishLanguageCode);
  const usedKeys = findUsedTranslationKeys();
  let failed = false;

  for (const key of usedKeys) {
    if (!Object.hasOwn(englishTranslations, key)) {
      console.error(`missing in en.json: ${key}`);
      failed = true;
    }
  }

  const languageFiles = readdirSync(i18nDirectory).filter((file) => file.endsWith(".json") && file !== `${englishLanguageCode}.json`);
  for (const file of languageFiles) {
    const languageCode = file.replace(/\.json$/, "");
    const report = validateLanguage(languageCode, englishTranslations);
    printLanguageReport(report);
    if (report.errors.length) failed = true;
  }

  printUnusedEnglishKeys(englishTranslations, usedKeys);
  return failed ? 1 : 0;
}

process.exitCode = main();
