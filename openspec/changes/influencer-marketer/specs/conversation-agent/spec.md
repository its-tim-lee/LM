## ADDED Requirements

### Requirement: AI continues conversation with history

The system SHALL call MiniMax Chat API to generate reply messages using the full conversation history.

#### Scenario: Reply generation
- **WHEN** an influencer has status "replied" and campaign enters replying step
- **THEN** system calls MiniMax with conversation agent prompt including full chat_history

### Requirement: Conversation agent prompt format

The system SHALL use the following prompt structure for conversation continuation:

**System message:**
```
You are a technical founder chatting with influencers on Twitter.
Goals: keep it natural, answer questions clearly, move toward letting them try EmbedForge, never sound like marketing copy.
Return JSON only.
```

**User message:**
```
Chat History: {chat_history as JSON array}
Generate the best next reply.
Return JSON: reply_text (string)
```

#### Scenario: Chat history format
- **WHEN** system constructs conversation prompt
- **THEN** chat_history includes all previous messages with role (assistant/user) and content

### Requirement: Reply added to history

The system SHALL maintain conversation continuity by updating chat history.

#### Scenario: Assistant reply recorded
- **WHEN** MiniMax returns reply_text
- **THEN** system appends message with role "assistant" to influencer's chat_history

#### Scenario: User reply recorded
- **WHEN** inbox scraping detects a reply from influencer
- **THEN** system appends message with role "user" to influencer's chat_history

### Requirement: Single reply cycle for demo

The system SHALL complete one reply cycle per influencer for the demo scope.

#### Scenario: Demo completion
- **WHEN** system has sent one reply to an influencer's response
- **THEN** campaign can transition to "done" step
