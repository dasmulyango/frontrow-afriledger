// Fetches today's public copy of Afriledger, checks it, and writes it beside a small index. Node 20 or later, no packages.
// It writes nothing when a check fails, so a partial or changed copy is never published.
//
//   node daily.mjs            fetch, check and write today's files
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const SOURCE = "https://frontrow.art/afriledger/copy";
const FIELDS = ["record", "work", "title", "artist", "type", "date", "price_minor", "currency", "level", "hash", "prev_hash"];

/** Reads the file, line by line. Throws on anything that is not exactly the agreed shape. */
export function read(text) {
  if (!text.endsWith("\n")) throw new Error("The file stops in the middle of a line.");
  return text
    .slice(0, -1)
    .split("\n")
    .map((line, i) => {
      const row = JSON.parse(line);
      if (Object.keys(row).join() !== FIELDS.join()) throw new Error(`Line ${i + 1} does not have the agreed fields.`);
      if (!/^[0-9a-f]{64}$/.test(row.hash) || !row.hash.startsWith(row.record)) throw new Error(`Line ${i + 1} has a bad fingerprint.`);
      return row;
    });
}

/** The fingerprints of each work, oldest first. Throws when a record does not name the one before it. */
export function chains(rows) {
  const works = new Map();
  for (const row of rows) {
    const chain = works.get(row.work) ?? [];
    if ((row.prev_hash ?? null) !== (chain.at(-1) ?? null)) throw new Error(`${row.work}: record ${row.record} does not follow on.`);
    works.set(row.work, [...chain, row.hash]);
  }
  return works;
}

/** Compares with the copy before: a work that is in both must keep every record it had, in the same order. */
export function compare(before, now) {
  const gone = [];
  for (const [work, old] of before) {
    const chain = now.get(work);
    if (!chain) gone.push(work);
    else if (old.some((hash, i) => chain[i] !== hash)) throw new Error(`${work} no longer matches the copy before.`);
  }
  return gone;
}

export function index(day, text, works, gone) {
  return {
    date: day,
    records: [...works.values()].reduce((n, chain) => n + chain.length, 0),
    sha256: createHash("sha256").update(text).digest("hex"),
    // Works that were in the copy before and are not on the site now. Their records stay in every earlier copy.
    left_the_site: gone,
    last_hash: Object.fromEntries([...works].map(([work, chain]) => [work, chain.at(-1)])),
  };
}

async function fetchCopy(tries = 3) {
  for (let i = 1; ; i++) {
    const res = await fetch(SOURCE, { headers: { "user-agent": "frontrow-afriledger" } }).catch(() => null);
    if (res?.ok) return res.text();
    if (i >= tries) throw new Error(`No copy after ${tries} tries. Last answer: ${res?.status ?? "none"}.`);
    await new Promise((r) => setTimeout(r, i * 60_000));
  }
}

async function main() {
  const day = new Date().toISOString().slice(0, 10);
  const dir = `copies/${day.slice(0, 4)}`;
  const file = `${dir}/${day}.jsonl`;
  if (existsSync(file)) return console.log(`${file} is already here.`);
  const text = await fetchCopy();
  const works = chains(read(text));
  const before = existsSync("latest.jsonl") ? chains(read(readFileSync("latest.jsonl", "utf8"))) : new Map();
  const summary = index(day, text, works, compare(before, works));
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, text);
  writeFileSync(`${dir}/${day}.json`, `${JSON.stringify(summary, null, 2)}\n`);
  writeFileSync("latest.jsonl", text);
  console.log(`${file}: ${summary.records} records, ${works.size} works.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
