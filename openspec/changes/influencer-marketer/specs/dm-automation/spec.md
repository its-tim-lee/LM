## ADDED Requirements

### Requirement: AI drafts first DM per influencer

The system SHALL call MiniMax Chat API to generate a personalized first DM for each selected influencer.

#### Scenario: DM drafting
- **WHEN** campaign enters drafting step with selected influencers
- **THEN** system calls MiniMax with DM writer prompt for each selected influencer

### Requirement: DM writer prompt format

The system SHALL use the following prompt structure for DM writing:

**System message:**
```
You are a real technical founder doing Twitter outreach.
Rules: sound human, short, no marketing buzzwords, no corporate tone, no emoji spam, technical but friendly.
Always return JSON only.
```

**User message:**
```
Product: {hardcoded EmbedForge description}
Outreach Angle: {outreach_angle from plan}
Influencer Handle: {handle}
Influencer Bio: {bio}
Write the first DM.
Return JSON: dm_text (string)
```

#### Scenario: DM stored on influencer
- **WHEN** MiniMax returns dm_text
- **THEN** system stores dm_text on influencer, adds to chat_history as assistant message, updates status to "drafted"

### Requirement: Content script sends DM

The system SHALL send DMs via Twitter DOM manipulation when commanded by the popup.

#### Scenario: Send DM command
- **WHEN** popup sends `sendDM` command with handle and text
- **THEN** content script opens DM compose for that user, enters text, and sends

#### Scenario: DM sent successfully
- **WHEN** content script confirms DM sent
- **THEN** system updates influencer status to "sent" and records sent_at timestamp

### Requirement: Content script reads inbox

The system SHALL read DM inbox to detect replies from contacted influencers.

#### Scenario: Read inbox command
- **WHEN** popup sends `readInbox` command
- **THEN** content script navigates to DM inbox and extracts recent messages

#### Scenario: Reply detected
- **WHEN** inbox contains a new message from a contacted influencer
- **THEN** system returns reply text and handle, adds to influencer's chat_history as user message, updates status to "replied"
