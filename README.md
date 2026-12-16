# Decentralized Internet Protocol

A small TypeScript/React prototype for exploring content-addressed storage and a peer-to-peer internet architecture. The repository is an early study, not a production network or a complete IPFS implementation.

## Status

The repository currently contains:

- A React/Vite browser concept UI that explains a four-layer architecture and renders a simulated node console.
- A runnable local content-addressed blockstore in `src/protocol/contentStore.ts`.
- Vitest coverage for deterministic identifiers, block writes and reads, listing, tamper detection, and malformed identifier rejection.
- Architecture notes that define current trust boundaries and a phased path toward a two-process read path.

The browser UI does not connect to peers. Its node table, topology, latency values, CID example, identity state, and “node check” are presentation data. The storage module is the only runnable protocol-adjacent core.

## What the storage prototype does

```text
bytes ── SHA-256 ──> CIDv1 (raw codec) ──> local .block file
  │                                      │
  └──────────── read + hash check <──────┘
```

`LocalContentStore` exposes `put`, `get`, and `list`. `put` calculates a CIDv1 using the raw codec and SHA-256 multihash, creates a local block file, and treats repeated writes of the same bytes as idempotent. `get` validates the identifier, reads the block, and recomputes the CID before returning bytes. `list` returns verified blocks in sorted filename order.

A matching CID verifies that retrieved bytes match the identifier. It does not prove authorship, availability, freshness, legality, or truth. A local copy is not replicated storage.

## Browser concept UI

Run the UI to inspect:

- The Resources, Protocols, Applications, and Coordination layers.
- A visual topology with four labeled example nodes.
- A storage request card showing the intended CID workflow.
- A simulated local node check and a static peer table.
- Roadmap states for documentation, a storage adapter, real peers, and governance.

The UI uses buttons and toast messages for navigation and simulated actions. The repository links, wallet connection, provider integration, peer discovery, and content exchange are not wired up.

## Repository structure

```text
client/src/pages/Home.tsx       Browser concept UI and simulated node console
client/src/App.tsx              Routes for / and /404
src/protocol/contentStore.ts    Local content-addressed blockstore
src/protocol/contentStore.test.ts Vitest tests for the storage boundary
docs/architecture.md            Trust boundaries and implementation sequence
docs/PROJECT_OVERVIEW.md        Detailed UI, storage, and roadmap notes
server/index.ts                 Express static-file server for production output
shared/                          Shared template constants
vite.config.ts                  Vite build configuration
package.json                    Supported development and validation scripts
```

## Setup and usage

Requirements: Node.js 20 or newer and pnpm 10. The lockfile records the expected pnpm version and dependency graph.

Install dependencies:

```bash
pnpm install --frozen-lockfile
```

Run the TypeScript check, unit tests, and production build:

```bash
pnpm check
pnpm test
pnpm build
```

Start the browser concept UI in development mode:

```bash
pnpm dev
```

The Vite development server prints the local URL. To preview the Vite output instead, use `pnpm preview`.

After `pnpm build`, serve the bundled application with:

```bash
pnpm start
```

The server uses `PORT` when set and otherwise listens on port `3000`:

```bash
PORT=4173 pnpm start
```

Run an isolated local storage experiment without adding application code:

```bash
pnpm exec tsx -e '
import { LocalContentStore } from "./src/protocol/contentStore.ts";
const store = new LocalContentStore("./.data/blocks");
const block = await store.put(new TextEncoder().encode("hello protocol"));
console.log(block);
console.log(new TextDecoder().decode(await store.get(block.cid)));
'
```

The experiment creates local data under `.data/`, which should not be committed.

## Testing and validation

`pnpm check` runs `tsc --noEmit`. `pnpm test` runs the Vitest suite under the repository root. `pnpm build` compiles the Vite client and bundles `server/index.ts` into `dist/`.

The storage tests cover repeatable CID generation, changed content producing a different CID, verified round trips, idempotent writes, sorted listing, missing-directory behavior, tampered block rejection, and malformed/path-traversal identifier rejection.

## Roadmap

1. **Local integrity — current:** keep the fixed raw/SHA-256 CID format, immutable local writes, hash-on-read verification, and focused tests.
2. **Two-process read path:** define a read-only request/response format with framing, size limits, timeouts, and error codes. Verify CIDs before returning bytes.
3. **Optional peer and provider integrations:** add explicit interfaces for authenticated transport, discovery, replication, and remote pinning. Measure availability, latency, egress, and provider concentration.
4. **Applications and coordination:** define browser-safe reads and offline caching, separate mutable naming from immutable content IDs, and evaluate narrow auditable policy registries.

## Limitations

The current code has no peer transport, discovery, replication, remote pinning adapter, identity, signatures, encryption, chunking, quotas, garbage collection, abuse controls, persistence migration, or general multicodec support. It does not implement libp2p, WTTP, Filecoin, smart contracts, tokens, governance, DNS replacement, or a hosted availability service.

The UI’s network and node information is simulated. The local blockstore provides one filesystem-backed copy. These boundaries must be addressed and tested before making claims about availability, interoperability, or decentralization.

## License

MIT. See [`LICENSE`](LICENSE).
