# Architecture

## Flow

```text
Client event
  -> POST /events
  -> payload validation
  -> trigger allowlist / removed-trigger guard
  -> KV deduplication
  -> KV cooldown
  -> Cloudflare Queue
  -> queue consumer
  -> template selection
  -> provider abstraction
  -> console or HTTP email delivery
  -> structured logs and optional D1 audit records
```

## Runtime Services

- Worker: API ingress and Queue consumer.
- KV: deduplication and cooldown state.
- Queue: durable async handoff between event intake and email sending.
- D1: optional audit logs for accepted events and send outcomes.
- React dashboard: operator UI for triggers, templates, delivery logs, and test events.

## Design Decisions

- The request path validates and queues only. Email delivery happens in the Queue consumer so provider failures do not slow down API clients.
- Trigger types are explicit. Removed triggers return `410`, unsupported triggers return `422`.
- Deduplication prefers stable event identifiers from metadata, then falls back to a deterministic payload hash.
- Cooldown is applied before enqueueing to avoid repeated customer emails during event bursts.
- The default provider mode is `console`, making the MVP usable locally without vendor credentials.
- The provider is abstracted so production can use any HTTP-based email service without changing queue or template code.
- D1 owns workspace configuration, trigger definitions, editable templates, and delivery logs.
- Dashboard calls the Worker APIs directly. CORS is enabled on the Worker so local Vite and production dashboard hosting can be separate.
