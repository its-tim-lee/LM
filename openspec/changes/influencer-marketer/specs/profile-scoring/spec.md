## ADDED Requirements

### Requirement: AI scores profiles for outreach fit

The system SHALL call MiniMax Chat API to score each scraped profile for relevance to the campaign.

#### Scenario: Scoring request
- **WHEN** campaign has raw profiles and enters scoring step
- **THEN** system calls MiniMax with profile scorer prompt containing all raw profiles

### Requirement: Profile scorer prompt format

The system SHALL use the following prompt structure for scoring:

**System message:**
```
You score Twitter profiles for technical influencer outreach.
Prefer: relevance to AI/ML, micro influencers, likely to reply.
Return JSON only.
```

**User message:**
```
Product: {hardcoded EmbedForge description}
Ideal Influencer: {ideal_influencer from plan}
Profiles: {raw_profiles as JSON}
For each profile return: handle, score (0-1), reason (short).
Return JSON array only.
```

#### Scenario: Prompt includes context
- **WHEN** system constructs scorer prompt
- **THEN** prompt includes ideal_influencer description and all raw profile data

### Requirement: Score response format

The system SHALL expect MiniMax to return scores in this format:

```typescript
interface ScoreResult {
  handle: string
  score: number  // 0-1
  reason: string
}
```

#### Scenario: Scores applied to profiles
- **WHEN** MiniMax returns score results
- **THEN** system updates each matching influencer with score, reason, and status "scored"

### Requirement: Top influencers selected

The system SHALL select the top 3 scored influencers for outreach.

#### Scenario: Selection by score
- **WHEN** all profiles are scored
- **THEN** system sorts by score descending and marks top 3 with status "selected"

#### Scenario: Fewer than 3 profiles
- **WHEN** fewer than 3 profiles are scored
- **THEN** system selects all scored profiles
