# Architecture Notes

## Scope

This repository currently implements one protocol-adjacent primitive: a local content-addressed blockstore. Given bytes, it computes a CIDv1 for the raw codec with a SHA-256 multihash, stores the bytes under that identifier, and verifies the identifier again on retrieval.

That primitive is useful because it separates **content identity** from a server location. It is not a network, an IPFS node, or a decentralized service. Availability is limited to the local directory until a separately designed transport or replication layer exists.

## Current component boundary

```text
caller
  │ put(bytes) / get(cid)
  ▼
LocalContentStore
  ├─ contentToCid(bytes)
  ├─ <cid>.block on a local filesystem
  └─ hash-on-read verification
```

`src/protocol/contentStore.ts` intentionally has no dependency on a provider, wallet, chain, browser, or global singleton. That makes the storage behavior testable and lets a future node process wrap it without changing the content identity boundary.

## Trust boundaries

| Boundary             | Assumption                               | Verification in this repository                           |
| -------------------- | ---------------------------------------- | --------------------------------------------------------- |
| Input bytes          | Caller supplies bytes to store           | CID is computed from the exact bytes                      |
| Local filesystem     | Files can be missing or tampered with    | Reads recompute and compare the CID                       |
| CID input            | Caller may provide malformed identifiers | Strict base32-style validation and safe path construction |
| Availability         | A local file remains available           | Not guaranteed; there is no replication                   |
| Remote peer/provider | Not present yet                          | No remote trust is implied                                |

A matching CID proves content integrity, not authorship, freshness, legality, availability, or truth. Those concerns require separate identity, naming, policy, and operations designs.

## Future node responsibilities

A later node can compose the blockstore with separate modules:

```text
node/
  content       local blockstore and verification (partly implemented)
  identity      key pair, peer ID, signatures (not implemented)
  transport     framed requests, limits, timeouts (not implemented)
  discovery     bootstrap, DHT, rendezvous, or delegated discovery (not implemented)
  replication   fetch, retry, pinset, and availability policy (not implemented)
  admin         local operator API and metrics (not implemented)
```

The local administrative API must not be mistaken for the peer protocol. Before adding either, define request framing, maximum sizes, timeout behavior, authentication, backpressure, and error semantics.

## Provider adapter boundary

A remote pinning service can be useful for durability, but it is an availability dependency rather than proof of decentralization. A future adapter should be explicit and server-side:

```ts
interface PinningAdapter {
  name: string;
  pin(cid: string, metadata?: Record<string, string>): Promise<void>;
  unpin(cid: string): Promise<void>;
  status(cid: string): Promise<"queued" | "pinned" | "failed" | "unknown">>;
}
```

Credentials must never be compiled into `client/`. Provider health and concentration should be measured rather than hidden behind marketing language.

## Development sequence

### Phase A — local integrity (current)

- deterministic CID generation for the fixed raw/SHA-256 format;
- immutable local block writes;
- hash-on-read verification;
- tests for repeatability, tampering, malformed identifiers, and listing.

### Phase B — two-process read path

- define a small read-only request/response format;
- add size limits, timeouts, and error codes;
- retrieve a block from another local process;
- verify the CID before returning bytes;
- document what remains centralized in the test setup.

### Phase C — optional provider and peer integrations

- add a provider adapter behind an explicit interface;
- add peer identities and authenticated transport;
- add discovery only after the transport threat model is written;
- measure availability, latency, egress, and provider concentration.

### Phase D — applications and coordination

- define browser-safe read behavior and offline caching;
- define mutable naming separately from immutable content IDs;
- evaluate governance only for narrow, auditable registries or grants;
- keep high-frequency content and peer traffic off-chain.

## Non-goals for the current release

- production readiness or high availability;
- claiming censorship resistance or real decentralization;
- token issuance, mining, or financial incentives;
- replacing HTTP, DNS, or every web standard;
- putting large content on a blockchain;
- treating a hosted gateway or pinning provider as a peer network;
- implementing WTTP, libp2p, Filecoin, smart contracts, or user-owned identity before their exact interfaces and failure modes are tested.
