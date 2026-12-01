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
 * Compares a localized value with its English value, including nested plural forms.
 *
 * @param {string} key - The translation key or plural-form path.
 * @param {unknown} sourceValue - The English value.
 * @param {unknown} translatedValue - The localized value.
 * @param {string[]} errors - The error list to append validation issues to.
 * @returns {void}
 */
function compareTranslationValue(key, sourceValue, translatedValue, errors) {
  const sourceIsPlural = isPluralForms(sourceValue);
  const translationIsPlural = isPluralForms(translatedValue);
  const sourceIsArray = Array.isArray(sourceValue);
  const translationIsArray = Array.isArray(translatedValue);

  if (sourceIsPlural !== translationIsPlural || sourceIsArray !== translationIsArray || typeof sourceValue !== typeof translatedValue) {
    const expectedType = sourceIsPlural ? "plural forms" : sourceIsArray ? "array" : typeof sourceValue;
    const actualType = translationIsPlural ? "plural forms" : translationIsArray ? "array" : typeof translatedValue;
    errors.push(`${key}: expected ${expectedType}, got ${actualType}`);
    return;
  }

  if (!sourceIsPlural) {
    if (!sameValues(getPlaceholders(String(sourceValue)), getPlaceholders(String(translatedValue)))) {
      errors.push(`${key}: placeholders differ`);
    }
    return;
  }

  const sourceForms = getKeys(sourceValue);
  const translatedForms = getKeys(translatedValue);
  for (const form of sourceForms) {
    if (!Object.hasOwn(translatedValue, form)) errors.push(`${key}: missing plural form ${form}`);
  }
  for (const form of translatedForms) {
    if (!Object.hasOwn(sourceValue, form)) errors.push(`${key}: extra plural form ${form}`);
  }
  for (const form of sourceForms) {
    if (Object.hasOwn(translatedValue, form)) {
      compareTranslationValue(`${key}.${form}`, sourceValue[form], translatedValue[form], errors);
    }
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
 * Validates that a language has exactly the English keys, value shapes and placeholders.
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

  for (const key of englishKeys) {
    if (!Object.hasOwn(translations, key)) errors.push(`${key}: missing key`);
  }
  for (const key of translatedKeys) {
    if (!Object.hasOwn(englishTranslations, key)) errors.push(`${key}: extra key`);
  }
  for (const key of englishKeys) {
    if (Object.hasOwn(translations, key)) {
      compareTranslationValue(key, englishTranslations[key], translations[key], errors);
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
