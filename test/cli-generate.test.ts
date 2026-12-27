import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

let dir: string;
beforeAll(() => void (dir = mkdtempSync(path.join(tmpdir(), "djsbot-generate-"))));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Runs `djs-bot generate` from the source, in the temporary folder. */
function generate(...args: string[]): Promise<{ code: number | null; out: string }> {
  const tsx = pathToFileURL(path.resolve("node_modules/tsx/dist/loader.mjs")).href;
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", tsx, path.resolve("src/cli.ts"), "generate", ...args], { cwd: dir });
    let out = "";
    child.stdout.on("data", (chunk) => (out += String(chunk)));
    child.stderr.on("data", (chunk) => (out += String(chunk)));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, out }));
  });
}

describe("djs-bot generate", () => {
  it("gives a name its own folder, and puts a path in the folder it names", async () => {
    const [single, nested, item, outside] = await Promise.all([
      generate("command", "Ping"),
      generate("command", "tickets/openTicket"),
      generate("menuitem", "tickets/archive"),
      generate("command", "../.."),
    ]);
    expect(single.code).toBe(0);
    expect(existsSync(path.join(dir, "features/ping/ping.command.ts"))).toBe(true);

    expect(nested.code).toBe(0);
    expect(readFileSync(path.join(dir, "features/tickets/open-ticket.command.ts"), "utf8")).toContain('name: "open-ticket"');

    expect(item.code).toBe(0);
    expect(readFileSync(path.join(dir, "features/tickets/archive.menuitem.ts"), "utf8")).toContain("export const ArchiveItem = defineMenuItem({");

    // Nothing is ever written outside the features folder.
    expect(outside.code).toBe(1);
    expect(outside.out).toContain("is not a name");
  }, 60_000);
});
