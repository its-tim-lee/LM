## Why

Manual influencer outreach is time-consuming: finding relevant micro-influencers, crafting personalized DMs, and tracking conversations across Twitter. This extension automates the discovery-to-conversation pipeline for EmbedForge, an open-source embedding orchestration library targeting AI/ML engineers.

## What Changes

- **New popup UI**: Simple text input for campaign goals, status display, and influencer list
- **New content script**: DOM automation for Twitter search, profile scraping, DM sending, and inbox reading
- **AI integration**: MiniMax Chat API for campaign planning, profile scoring, DM drafting, and conversation continuation
- **Local persistence**: Campaign state, influencer data, and chat histories stored in LocalStorage

## Capabilities

### New Capabilities

- `campaign-planning`: AI generates Twitter search queries and outreach strategy from user goal
- `twitter-scraping`: Content script searches Twitter and extracts profile data (handle, bio, followers)
- `profile-scoring`: AI scores and ranks scraped profiles for outreach fit
- `dm-automation`: Send first DM, read inbox replies via Twitter DOM manipulation
- `conversation-agent`: AI continues conversations using full chat history

### Modified Capabilities

None — this is a greenfield extension.

## Impact

- **Files**: Complete rewrite of `src/popup/`, new content script logic in `src/content/`
- **Manifest**: Add `activeTab`, `storage` permissions; restrict content script to `twitter.com`
- **Dependencies**: None new (using fetch for MiniMax API)
- **External**: MiniMax API (hardcoded key), Twitter DOM (assumed stable for demo)
