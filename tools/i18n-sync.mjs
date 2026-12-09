// Keeps every locale's top-level keys in the same order as src/i18n/en.json.
// Existing translations are preserved; missing values start from English.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const rootDirectory = fileURLToPath(new URL("..", import.meta.url));
const i18nDirectory = join(rootDirectory, "src", "i18n");
const englishLanguageCode = "en";

/**
 * Reads a JSON dictionary and reports a useful error for malformed locale files.
 *
 * @param {string} filePath - Path to the JSON file.
 * @returns {Record<string, unknown>} The parsed translation dictionary.
 */
function readDictionary(filePath) {
  const value = JSON.parse(readFileSync(filePath, "utf8"));
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(filePath + " must contain a JSON object.");
  }
  return value;
}

/**
 * Finds available locale codes, excluding the English source file.
 *
 * @returns {string[]} Locale codes in alphabetical order.
 */
function getAvailableLanguageCodes() {
  return readdirSync(i18nDirectory)
    .filter((file) => file.endsWith(".json") && file !== englishLanguageCode + ".json")
    .map((file) => file.replace(/\.json$/, ""))
    .sort();
}

/**
 * Parses the optional language argument.
 *
 * @param {string[]} args - Command-line arguments after the script name.
 * @param {string[]} availableLanguageCodes - Locale codes found in src/i18n.
 * @returns {string[] | null} Requested locale codes, or null when help was requested.
 */
function getTargetLanguageCodes(args, availableLanguageCodes) {
  if (args.length === 1 && (args[0] === "--help" || args[0] === "-h")) return null;
  if (args.length > 1) throw new Error("Pass at most one language code.");

  if (args.length === 0) return availableLanguageCodes;

  const languageCode = args[0].replace(/\.json$/, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(languageCode)) {
    throw new Error("Invalid language code: " + args[0]);
  }
  if (languageCode === englishLanguageCode) {
    throw new Error("en.json is the source file and cannot be synchronized.");
  }
  if (!availableLanguageCodes.includes(languageCode)) {
    throw new Error("Unknown language code: " + languageCode);
  }
  return [languageCode];
}

/**
 * Creates a locale dictionary that has exactly the English keys in English order.
 *
 * Existing localized values are retained. Missing keys receive their English
 * source value, and keys absent from English are omitted.
 *
 * @param {Record<string, unknown>} englishTranslations - English source dictionary.
 * @param {Record<string, unknown>} currentTranslations - Current locale dictionary.
 * @returns {{ translations: Record<string, unknown>, added: number, removed: number, orderChanged: boolean }}
 * The synchronized dictionary and a summary of key changes.
 */
function synchronizeTranslations(englishTranslations, currentTranslations) {
  const englishKeys = Object.keys(englishTranslations);
  const currentKeys = Object.keys(currentTranslations);
  const sharedCurrentOrder = currentKeys.filter((key) => Object.hasOwn(englishTranslations, key));
  const sharedEnglishOrder = englishKeys.filter((key) => Object.hasOwn(currentTranslations, key));
  const translations = Object.fromEntries(
    englishKeys.map((key) => [
      key,
      Object.hasOwn(currentTranslations, key) ? currentTranslations[key] : englishTranslations[key],
    ]),
  );

  return {
    translations,
    added: englishKeys.filter((key) => !Object.hasOwn(currentTranslations, key)).length,
    removed: currentKeys.filter((key) => !Object.hasOwn(englishTranslations, key)).length,
    orderChanged: JSON.stringify(sharedCurrentOrder) !== JSON.stringify(sharedEnglishOrder),
  };
}

/**
 * Plans one locale update without writing it to disk.
 *
 * @param {string} languageCode - Locale code to synchronize.
 * @param {Record<string, unknown>} englishTranslations - English source dictionary.
 * @returns {{ languageCode: string, filePath: string, content: string, added: number, removed: number, orderChanged: boolean, changed: boolean }}
 * The file content and synchronization summary.
 */
function createSyncPlan(languageCode, englishTranslations) {
  const filePath = join(i18nDirectory, languageCode + ".json");
  const currentTranslations = readDictionary(filePath);
  const result = synchronizeTranslations(englishTranslations, currentTranslations);
  const content = JSON.stringify(result.translations, null, 2) + "\n";
  const currentContent = readFileSync(filePath, "utf8");

  return {
    languageCode,
    filePath,
    content,
    added: result.added,
    removed: result.removed,
    orderChanged: result.orderChanged,
    changed: content !== currentContent,
  };
}

/**
 * Prints the command usage.
 *
 * @returns {void}
 */
function printUsage() {
  console.log("Usage: node tools/i18n-sync.mjs [language]");
  console.log("Pass a locale code such as uk to sync one file; omit it to sync all locales.");
}

/**
 * Synchronizes the requested locale files and returns the process exit code.
 *
 * All target files are parsed and planned before any file is written, so a
 * malformed locale does not leave a partial all-languages synchronization.
 *
 * @returns {number} Zero on success, one on invalid input or file errors.
 */
function main() {
  try {
    const availableLanguageCodes = getAvailableLanguageCodes();
    const targetLanguageCodes = getTargetLanguageCodes(process.argv.slice(2), availableLanguageCodes);
    if (targetLanguageCodes === null) {
      printUsage();
      return 0;
    }

    const englishTranslations = readDictionary(join(i18nDirectory, englishLanguageCode + ".json"));
    const plans = targetLanguageCodes.map((languageCode) => createSyncPlan(languageCode, englishTranslations));

    for (const plan of plans) {
      if (plan.changed) writeFileSync(plan.filePath, plan.content);
      const order = plan.orderChanged ? "key order aligned" : "key order already aligned";
      const result = plan.changed ? "updated" : "already in sync";
      console.log(
        plan.languageCode +
          ": added " + plan.added +
          ", removed " + plan.removed +
          ", " + order +
          ", " + result,
      );
    }
    return 0;
  } catch (error) {
    console.error("i18n sync: " + error.message);
    return 1;
  }
}

process.exitCode = main();
