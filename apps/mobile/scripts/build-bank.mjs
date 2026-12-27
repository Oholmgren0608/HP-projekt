// Skapar appens inbyggda frågebank ur webbens offlinekopia, utan UHR:s frågor
// (docs/ios-app/plan.md). Skrivs till generated/, som inte checkas in.
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../../../src/lib/content/fallback-bank.json", import.meta.url));
const target = fileURLToPath(new URL("../generated/", import.meta.url));

const bank = JSON.parse(readFileSync(source, "utf8"));
const questions = bank.questions.filter((q) => !q.id.startsWith("hp-"));

mkdirSync(target, { recursive: true });
writeFileSync(`${target}bank.json`, JSON.stringify({ questions, reflect: bank.reflect }));
writeFileSync(`${target}bank-meta.json`, JSON.stringify({ bundledAt: Math.floor(statSync(source).mtimeMs) }));

// Indelade förklaringar (scripts/forklaringar/README.md), bara för frågor som finns i appen.
const folder = fileURLToPath(new URL("../../../content/forklaringar/", import.meta.url));
const split = Object.assign({}, ...readdirSync(folder).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(folder + f, "utf8"))));
const explanations = Object.fromEntries(questions.filter((q) => split[q.id]).map((q) => [q.id, split[q.id]]));
writeFileSync(`${target}explanations.json`, JSON.stringify(explanations));
console.log(`Indelade förklaringar: ${Object.keys(explanations).length}.`);
console.log(`Appens frågebank: ${questions.length} egna frågor (${bank.questions.length - questions.length} UHR-frågor utelämnade).`);
