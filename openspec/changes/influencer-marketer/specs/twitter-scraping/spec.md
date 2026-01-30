## ADDED Requirements

### Requirement: Content script searches Twitter

The system SHALL execute Twitter searches via DOM manipulation when commanded by the popup.

#### Scenario: Search command execution
- **WHEN** popup sends `search` command with a query string
- **THEN** content script navigates to Twitter search, enters query, and waits for results to load

### Requirement: Content script scrapes profile data

The system SHALL extract profile information from Twitter search results.

#### Scenario: Profile extraction from search results
- **WHEN** search results are loaded
- **THEN** content script extracts handle, display_name, bio, and follower_count for each visible profile

#### Scenario: Multiple search queries
- **WHEN** campaign plan contains multiple search_queries
- **THEN** system executes each query and aggregates unique profiles (deduplicated by handle)

### Requirement: Profile data structure

The system SHALL return profile data in the following format:

```typescript
interface Profile {
  handle: string      // @username
  display_name: string
  bio: string
  follower_count: number
}
```

#### Scenario: Profile data is complete
- **WHEN** content script returns profile data
- **THEN** each profile contains all four required fields (handle, display_name, bio, follower_count)

### Requirement: Scraped profiles stored as raw

The system SHALL store scraped profiles in campaign state with status "raw".

#### Scenario: Profiles added to campaign
- **WHEN** content script returns profiles from search
- **THEN** each profile is added to campaign.influencers with status "raw"
