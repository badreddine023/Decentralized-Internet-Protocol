import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const CID_VERSION = 0x01;
const RAW_CODEC = 0x55;
const SHA256_CODE = 0x12;
const SHA256_LENGTH = 32;

export interface StoredBlock {
  cid: string;
  size: number;
}

export interface ContentStore {
  put(content: Uint8Array): Promise<StoredBlock>;
  get(cid: string): Promise<Uint8Array>;
  list(): Promise<StoredBlock[]>;
}

/**
 * A local, content-addressed blockstore.
 *
 * This deliberately implements only the storage and verification boundary. It
 * has no peer transport, discovery, pinning service, identity, or replication.
 */
export class LocalContentStore implements ContentStore {
  constructor(private readonly rootDirectory: string) {}

  async put(content: Uint8Array): Promise<StoredBlock> {
    const bytes = Uint8Array.from(content);
    const cid = contentToCid(bytes);
    await mkdir(this.rootDirectory, { recursive: true });
    const filePath = this.blockPath(cid);

    try {
      await readFile(filePath);
    } catch (error) {
      if (!isMissingFile(error)) throw error;
      await writeFile(filePath, bytes, { flag: "wx" });
    }

    return { cid, size: bytes.byteLength };
  }

  async get(cid: string): Promise<Uint8Array> {
    assertCid(cid);
    const content = Uint8Array.from(await readFile(this.blockPath(cid)));
    if (contentToCid(content) !== cid) {
      throw new Error(`Stored block failed CID verification: ${cid}`);
    }
    return content;
  }

  async list(): Promise<StoredBlock[]> {
    let entries: string[];
    try {
      entries = await readdir(this.rootDirectory);
    } catch (error) {
      if (isMissingFile(error)) return [];
      throw error;
    }

    const blocks: StoredBlock[] = [];
    for (const entry of entries
      .filter(name => name.endsWith(".block"))
      .sort()) {
      const cid = entry.slice(0, -".block".length);
      assertCid(cid);
      const content = await this.get(cid);
      blocks.push({ cid, size: content.byteLength });
    }
    return blocks;
  }

  private blockPath(cid: string): string {
    assertCid(cid);
    return path.join(this.rootDirectory, `${cid}.block`);
  }
}

/** Create a CIDv1 (raw codec, SHA-256 multihash) for a byte sequence. */
export function contentToCid(content: Uint8Array): string {
  const digest = createHash("sha256").update(content).digest();
  const cidBytes = Buffer.concat([
    Buffer.from([CID_VERSION, RAW_CODEC, SHA256_CODE, SHA256_LENGTH]),
    digest,
  ]);
  return `b${base32Encode(cidBytes)}`;
}

function assertCid(cid: string): void {
  if (!/^b[a-z2-7]+$/.test(cid)) {
    throw new Error(`Invalid CIDv1 base32 identifier: ${cid}`);
  }
}

function base32Encode(bytes: Uint8Array): string {
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let output = "";
  let buffer = 0;
  let bits = 0;

  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += alphabet[(buffer >>> bits) & 31];
    }
  }
  if (bits > 0) output += alphabet[(buffer << (5 - bits)) & 31];
  return output;
}

function isMissingFile(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
