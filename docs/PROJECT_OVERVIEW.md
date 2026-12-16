# Project overview

This repository separates an explanatory browser concept from a small runnable storage primitive. The separation is intentional: the UI communicates a proposed architecture, while the storage module provides a narrow behavior that can be tested locally.

## Browser concept UI

The entry route is `/`, rendered by `client/src/App.tsx` and `client/src/pages/Home.tsx`. The page is a dark, single-page React experience with these sections:

- **Architecture:** four selectable layers named Resources, Protocols, Applications, and Coordination. Selecting a layer changes the explanatory panel; it does not invoke a protocol.
- **Storage band:** a static request card shows a PUT-style content path, an example CID, and intended IPFS/Filecoin terminology. It is not backed by `LocalContentStore` or a remote provider.
- **Node console:** a static table lists four example cities, roles, statuses, and latencies. “Run local check” waits briefly and displays a success toast. No network request is made.
- **Roadmap:** the page labels documentation as done, a storage adapter as current, and peer connectivity and governance as future work.

Buttons that mention repository access, adapters, wallets, or contribution display roadmap notifications. The UI has no wallet, key, peer, provider, or content exchange integration.

## Local content-addressed storage

`src/protocol/contentStore.ts` defines the following interfaces:

```ts
interface StoredBlock {
  cid: string;
  size: number;
}

interface ContentStore {
  put(content: Uint8Array): Promise<StoredBlock>;
  get(cid: string): Promise<Uint8Array>;
  list(): Promise<StoredBlock[]>;
}
```

`LocalContentStore` writes files named `<cid>.block` below the directory supplied to its constructor. `put` copies the input bytes, calculates a CIDv1 for the raw codec with a SHA-256 multihash, creates the directory if needed, and avoids overwriting an existing block. `get` accepts only the module’s lowercase base32-shaped CID form, reads the corresponding file, recalculates the CID, and rejects changed bytes. `list` ignores non-block files, sorts block filenames, and verifies every returned block through `get`.

The CID encoder is deliberately fixed to the format used by this module. It is not a general-purpose CID or multicodec library. The file path is local to one process or filesystem and is not a peer address.

## Trust boundary

The storage boundary verifies byte integrity after retrieval. It does not establish who created the bytes or whether anyone else can retrieve them. A future network layer would need separate decisions for identity, authenticated transport, request framing, maximum sizes, timeouts, backpressure, discovery, replication, and operator APIs.

A future provider adapter should remain an explicit server-side integration. Credentials must not enter `client/`, and a provider should be described as an availability dependency rather than as the peer network itself.

## Development sequence

### Phase A: local integrity (current)

Keep deterministic CID generation, immutable local block creation, hash-on-read checks, and tests for repeatability, tampering, malformed identifiers, and listing.

### Phase B: two-process read path

Add a read-only protocol between two local processes. Define framing, maximum request and response sizes, timeouts, error codes, and CID verification. Document which parts of the test setup remain centralized.

### Phase C: peer and provider integrations

Add peer identity and authenticated transport before discovery. Evaluate discovery and replication only after the transport threat model is written. Add a provider adapter behind an explicit interface and measure availability, latency, egress, and concentration.

### Phase D: applications and coordination

Define browser-safe reads and offline caching. Keep mutable naming separate from immutable content identifiers. Consider governance only for narrow registries or grants with auditable rules.

Each phase should add a tested boundary without changing the meaning of a CID: it names verified bytes, not authorship, truth, or availability.
