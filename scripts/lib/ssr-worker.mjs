import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { pathToFileURL } from "node:url";

const [, , entryFile, inputFile, outputFile] = process.argv;
if (!entryFile || !inputFile || !outputFile) {
  throw new Error("Usage: ssr-worker.mjs <entry-server-bundle> <routes.json> <results.json>");
}

const urls = JSON.parse(readFileSync(inputFile, "utf8"));
const module = await import(pathToFileURL(entryFile).href);
if (typeof module.render !== "function") {
  throw new Error("SSR entry does not export render(url).");
}

const results = urls.map((url) => ({ url, ...module.render(url) }));
writeFileSync(outputFile, JSON.stringify(results));
