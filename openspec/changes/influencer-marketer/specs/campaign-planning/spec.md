## ADDED Requirements

### Requirement: User can input campaign goal

The system SHALL provide a text input in the popup UI where the user enters their outreach goal in natural language.

#### Scenario: User enters goal and starts campaign
- **WHEN** user types a goal (e.g., "Find AI researchers who might try EmbedForge") and clicks "Go"
- **THEN** system stores the goal and transitions to planning step

### Requirement: AI generates campaign plan from goal

The system SHALL call MiniMax Chat API to generate a campaign plan from the user's goal and hardcoded product description.

#### Scenario: Successful plan generation
- **WHEN** campaign enters planning step with a user goal
- **THEN** system calls MiniMax with campaign planner prompt and receives JSON response containing search_queries (array), ideal_influencer (string), and outreach_angle (string)

#### Scenario: Plan is stored
- **WHEN** MiniMax returns a valid campaign plan
- **THEN** system stores plan in campaign state and transitions to searching step

### Requirement: Campaign planner prompt format

The system SHALL use the following prompt structure for campaign planning:

**System message:**
```
You are an influencer outreach agent for technical founders.
You help find micro-influencers on Twitter, plan outreach, and talk like a real human founder.
Always output valid JSON only.
```

**User message:**
```
Product: {hardcoded EmbedForge description}
User Goal: {user_goal}
Generate search_queries, ideal_influencer, outreach_angle.
Return JSON only.
```

#### Scenario: Prompt includes product context
- **WHEN** system constructs campaign planner prompt
- **THEN** prompt includes hardcoded EmbedForge description and user's goal text
