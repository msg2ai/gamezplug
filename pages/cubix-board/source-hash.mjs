import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function sourceHash(dir = import.meta.dirname) {
  const hash = createHash("sha256");
  const files = readdirSync(join(dir, "src"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
  for (const file of [...files, join(dir, "build.mjs"), join(dir, "package.json")]) {
    const source = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    hash.update(file.slice(dir.length).replace(/\\/g, "/")).update("\0").update(source).update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}
