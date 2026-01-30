## Context

This is a greenfield Chrome extension built on CRXJS + React 19. The current codebase has boilerplate popup, sidepanel, and content script scaffolding. We're building an influencer outreach automation tool for EmbedForge (an open-source embedding library).

**Constraints:**
- Single-run demo focus (not a persistent background agent)
- Twitter DOM manipulation assumed stable (no resilience layer)
- MiniMax API key hardcoded (personal use only)
- No external database — browser-local storage only

## Goals / Non-Goals

**Goals:**
- Automate the find → score → DM → reply workflow for micro-influencer outreach
- Provide simple UI for campaign input and status visibility
- Persist campaign state across popup open/close cycles
- Generate human-sounding, technical-but-friendly DMs via AI

**Non-Goals:**
- Background agent that runs without user interaction
- Resilient DOM selectors that survive Twitter updates
- Multi-user deployment or API key management UI
- Rate limiting, retry logic, or error recovery
- Sidepanel UI (popup only)

## Decisions

### Decision 1: Popup as orchestrator (not service worker)

**Choice:** Popup manages all state, API calls, and coordinates content script.

**Alternatives considered:**
- Service worker: More resilient, runs in background — but adds complexity for a demo
- Content script as brain: Tighter Twitter integration — but harder to show UI feedback

**Rationale:** Popup is simplest. User clicks extension, sees UI, watches progress. If popup closes, state is in LocalStorage and can resume. For a single-run demo, this is sufficient.

### Decision 2: LocalStorage for persistence

**Choice:** All campaign data stored in `chrome.storage.local`.

**Alternatives considered:**
- Firestore: Persistent across devices, supports sync — but requires auth setup
- IndexedDB: More structured — but overkill for this data volume

**Rationale:** `chrome.storage.local` is simple, synchronous-feeling API, persists across sessions, and sufficient for single-campaign state.

### Decision 3: Message-passing architecture

**Choice:** Popup sends commands to content script via `chrome.tabs.sendMessage`, content script returns DOM data.

```
┌──────────┐                      ┌──────────────┐
│  Popup   │ ──── command ──────► │   Content    │
│          │ ◄─── response ────── │   Script     │
│  • State │                      │  • DOM ops   │
│  • AI    │                      │  (twitter)   │
│  • UI    │                      └──────────────┘
└──────────┘
```

**Rationale:** Clean separation. Popup never touches DOM, content script never calls APIs.

### Decision 4: Single campaign model

**Choice:** One active campaign at a time. Starting a new campaign replaces the old one.

**Rationale:** Simplifies state management. No campaign list UI needed.

### Decision 5: Chat history per influencer

**Choice:** Each influencer has their own `chat_history` array for conversation continuity.

```typescript
interface Influencer {
  handle: string
  chat_history: Array<{ role: 'assistant' | 'user', content: string }>
  // ...
}
```

**Rationale:** MiniMax chat API expects message history. Storing per-influencer allows natural conversation continuation.

## Data Model

```typescript
interface Campaign {
  user_goal: string
  product: string  // hardcoded
  created_at: number
  step: 'idle' | 'planning' | 'searching' | 'scoring' | 'drafting' | 'sending' | 'listening' | 'replying' | 'done'

  plan?: {
    search_queries: string[]
    ideal_influencer: string
    outreach_angle: string
  }

  influencers: Influencer[]
}

interface Influencer {
  handle: string
  display_name: string
  bio: string
  follower_count: number
  score?: number
  reason?: string
  status: 'raw' | 'scored' | 'selected' | 'drafted' | 'sent' | 'replied'
  chat_history: Array<{ role: 'assistant' | 'user', content: string }>
  dm_text?: string
}
```

## Content Script Commands

| Command | Input | Output |
|---------|-------|--------|
| `search` | `{ query: string }` | `{ profiles: Profile[] }` |
| `sendDM` | `{ handle: string, text: string }` | `{ success: boolean }` |
| `readInbox` | `{}` | `{ replies: Reply[] }` |

## MiniMax Prompts

Four AI calls, all returning JSON:

1. **Campaign Planner** — generates search queries + outreach angle
2. **Profile Scorer** — scores profiles for relevance (0-1)
3. **DM Writer** — drafts first message per influencer
4. **Conversation Agent** — continues chat with history

All use same system persona: technical founder, human tone, no marketing speak.

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Twitter DOM changes break scraping | Accept for demo; would need selector abstraction layer for production |
| Popup closes mid-workflow | State in LocalStorage; can resume on reopen |
| MiniMax API errors | None — demo assumes it works |
| Rate limiting by Twitter | None — manual pacing by user |
| Hardcoded API key exposed | Personal use only; would need backend proxy for distribution |
