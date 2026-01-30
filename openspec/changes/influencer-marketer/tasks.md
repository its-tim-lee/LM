## 1. Setup & Configuration

- [x] 1.1 Update manifest.config.ts: add `activeTab`, `storage` permissions; restrict content_scripts matches to `*://twitter.com/*` and `*://x.com/*`
- [x] 1.2 Create `src/lib/constants.ts` with hardcoded MINIMAX_API_KEY, EMBEDFORGE_DESCRIPTION, and TONE constants

## 2. Data Layer

- [x] 2.1 Create `src/lib/types.ts` with Campaign, Influencer, and CampaignPlan interfaces
- [x] 2.2 Create `src/lib/storage.ts` with getCampaign(), saveCampaign(), clearCampaign() using chrome.storage.local

## 3. MiniMax API Integration

- [x] 3.1 Create `src/lib/minimax.ts` with callMiniMax(systemPrompt, userPrompt) → JSON response
- [x] 3.2 Create `src/lib/prompts.ts` with buildCampaignPlannerPrompt(goal), buildScorerPrompt(profiles, idealInfluencer), buildDMWriterPrompt(handle, bio, outreachAngle), buildConversationPrompt(chatHistory)

## 4. Content Script - Twitter DOM

- [x] 4.1 Create `src/content/twitter.ts` with searchTwitter(query) → Profile[]
- [x] 4.2 Add scrapeProfiles() helper to extract handle, display_name, bio, follower_count from search results
- [x] 4.3 Add sendDM(handle, text) → boolean to open DM compose, enter text, send
- [x] 4.4 Add readInbox() → Reply[] to scrape recent DM messages
- [x] 4.5 Update `src/content/main.tsx` to listen for chrome.runtime.onMessage and dispatch to twitter.ts functions

## 5. Popup UI

- [x] 5.1 Rewrite `src/popup/App.tsx` with: text input for goal, Go button, status line, influencer list
- [x] 5.2 Add `src/popup/App.css` with minimal styling (simple layout, no fancy design)
- [x] 5.3 Display campaign step and progress in status area
- [x] 5.4 Show influencer list with handle, score, and status badge

## 6. Workflow Orchestration

- [x] 6.1 Create `src/lib/workflow.ts` with runCampaign(goal) async function that sequences all steps
- [x] 6.2 Implement step: planning — call MiniMax campaign planner, store plan
- [x] 6.3 Implement step: searching — send search commands to content script, collect profiles
- [x] 6.4 Implement step: scoring — call MiniMax scorer, update influencer scores, select top 3
- [x] 6.5 Implement step: drafting — call MiniMax DM writer for each selected influencer
- [x] 6.6 Implement step: sending — send DM commands to content script for each drafted influencer
- [x] 6.7 Implement step: listening — send readInbox command, detect replies, update chat history
- [x] 6.8 Implement step: replying — call MiniMax conversation agent for replied influencers, send reply

## 7. Integration

- [x] 7.1 Wire popup Go button to workflow.runCampaign()
- [x] 7.2 Add state subscription in popup to reflect campaign.step and influencers changes
- [x] 7.3 Test end-to-end flow on Twitter with console logging
