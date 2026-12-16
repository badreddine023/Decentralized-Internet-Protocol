import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalContentStore, contentToCid } from "./contentStore";

const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map(directory => rm(directory, { recursive: true, force: true }))
  );
});

describe("contentToCid", () => {
  it("returns a deterministic CIDv1 for the same bytes", () => {
    const content = new TextEncoder().encode("decentralized storage");
    expect(contentToCid(content)).toBe(contentToCid(Uint8Array.from(content)));
    expect(contentToCid(content)).toMatch(/^b[a-z2-7]+$/);
  });

  it("changes when the content changes", () => {
    expect(contentToCid(new TextEncoder().encode("a"))).not.toBe(
      contentToCid(new TextEncoder().encode("b"))
    );
  });
});

describe("LocalContentStore", () => {
  async function createStore(): Promise<LocalContentStore> {
    const directory = await mkdtemp(path.join(os.tmpdir(), "dip-store-"));
    temporaryDirectories.push(directory);
    return new LocalContentStore(directory);
  }

  it("stores, retrieves, and lists verified blocks", async () => {
    const store = await createStore();
    const content = new TextEncoder().encode("hello peers");

    const stored = await store.put(content);

    expect(await store.get(stored.cid)).toEqual(content);
    expect(await store.list()).toEqual([stored]);
    expect(await store.put(content)).toEqual(stored);
  });

  it("rejects tampered blocks during retrieval", async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "dip-store-"));
    temporaryDirectories.push(directory);
    const store = new LocalContentStore(directory);
    const stored = await store.put(new TextEncoder().encode("original"));
    await writeFile(path.join(directory, `${stored.cid}.block`), "tampered");

    await expect(store.get(stored.cid)).rejects.toThrow(
      "failed CID verification"
    );
  });

  it("returns an empty list for a new directory", async () => {
    const directory = path.join(
      os.tmpdir(),
      `dip-missing-${Date.now()}-${Math.random()}`
    );
    temporaryDirectories.push(directory);
    expect(await new LocalContentStore(directory).list()).toEqual([]);
  });

  it("rejects path traversal and malformed identifiers", async () => {
    const store = await createStore();
    await expect(store.get("../outside")).rejects.toThrow("Invalid CID");
  });
});
