# Decentralized Internet Protocol

A technical exploration of content-addressed storage and interoperable peer-to-peer systems. This repository is an early prototype, not a production network or a claim that the internet is already decentralized.

## Current status

The repository contains two separate pieces:

- **Browser concept UI:** a static React/Vite explanation of a layered architecture and a simulated node console.
- **Runnable storage core:** a small Node/TypeScript local blockstore in `src/protocol/contentStore.ts`.

The storage core accepts bytes, computes a CIDv1 using the raw codec and SHA-256 multihash, writes the block to a local directory, and verifies the CID again when reading. It is intentionally bounded: it does not connect peers, discover nodes, pin data with a remote service, provide identity, or make any decentralization guarantee.

## What the prototype demonstrates

```text
bytes ──SHA-256──> CIDv1 ──> local block file
  │                         │
  └──── read + hash check <─┘
```

This is the first useful boundary for a larger system: content can be named independently of a server URL and a recipient can verify that retrieved bytes match the name. The implementation is compatible with the structure of a CIDv1 raw/SHA-256 identifier, but it is not a complete IPFS node and does not implement the IPFS networking stack.

## Architecture boundary

```text
Implemented here
  content bytes → CID calculation → local blockstore → verified retrieval

Planned integrations (not implemented)
  local blockstore → peer transport/discovery → replication and availability
  local node → optional pinning adapter → provider durability
  verified content → application protocols and mutable naming
  measured resources → narrowly scoped governance experiments
```

The UI uses language such as “explore” and “simulated” because its node state is presentation data. Hosted pinning, Filecoin, libp2p, WTTP, smart contracts, tokens, and governance are documented directions only; no credentials or external provider calls are included.

See [`docs/architecture.md`](docs/architecture.md) for trust boundaries, milestones, and the decisions that must be made before adding networking.

## Getting started

Requirements: Node.js 20+ and pnpm 10+.

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

Run the browser concept UI locally:

```bash
pnpm dev
```

Run an isolated storage experiment with the TypeScript module:

```bash
pnpm exec tsx -e '
import { LocalContentStore } from "./src/protocol/contentStore.ts";
const store = new LocalContentStore("./.data/blocks");
const block = await store.put(new TextEncoder().encode("hello protocol"));
console.log(block);
console.log(new TextDecoder().decode(await store.get(block.cid)));
'
```

The `.data/` directory is local experiment data and should not be committed. A CID is only a verifiable content name; storing one local copy does not make the content highly available.

## Repository layout

```text
client/                 React/Vite concept UI
src/protocol/           runnable local content-addressed storage core
src/protocol/*.test.ts  Vitest tests for deterministic behavior and integrity checks
docs/architecture.md    scope, trust boundaries, and next milestones
server/                 static production serving wrapper
shared/                  template-shared constants
```

## Limitations and next steps

The prototype has one storage backend, no chunking, no garbage collection, no quotas, no encryption, no signatures, no peer identity, no transport, no discovery, no replication, no pinning adapter, no abuse controls, and no persistence format migration. The current CID encoder covers the fixed identifier format used by this module; it is not a general multicodec library.

A responsible next increment would be a separately tested read-only adapter between two local processes, with explicit framing, timeouts, quotas, and CID verification. Only after that boundary is reproducible should the project evaluate libp2p discovery or a remote pinning adapter. A hosted provider would remain an availability dependency, not “the decentralized network.”

## License

MIT. See [`LICENSE`](LICENSE).
