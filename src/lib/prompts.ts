import { EMBEDFORGE_DESCRIPTION, TONE } from './constants'
import type { ChatMessage, Profile } from './types'

/**
 * Build system and user prompts for campaign planning
 */
export function buildCampaignPlannerPrompt(goal: string): {
  system: string
  user: string
} {
  return {
    system: `You are an influencer outreach agent for technical founders.
You help find micro-influencers on Twitter, plan outreach, and talk like a real human founder.
Always output valid JSON only.`,
    user: `Product: ${EMBEDFORGE_DESCRIPTION}

User Goal: ${goal}

Generate search_queries, ideal_influencer, outreach_angle.
Return JSON only with this structure:
{
  "search_queries": ["query1", "query2", "query3"],
  "ideal_influencer": "description of ideal target",
  "outreach_angle": "how to approach them"
}`,
  }
}

/**
 * Build system and user prompts for profile scoring
 */
export function buildScorerPrompt(
  profiles: Profile[],
  idealInfluencer: string
): { system: string; user: string } {
  return {
    system: `You score Twitter profiles for technical influencer outreach.
Prefer: relevance to AI/ML, micro influencers, likely to reply.
Return JSON only.`,
    user: `Product: ${EMBEDFORGE_DESCRIPTION}

Ideal Influencer: ${idealInfluencer}

Profiles: ${JSON.stringify(profiles, null, 2)}

For each profile return: handle, score (0-1), reason (short).
Return JSON array only with this structure:
[
  { "handle": "@username", "score": 0.85, "reason": "short reason" }
]`,
  }
}

/**
 * Build system and user prompts for DM writing
 */
export function buildDMWriterPrompt(
  handle: string,
  bio: string,
  outreachAngle: string
): { system: string; user: string } {
  return {
    system: TONE.system,
    user: `Product: ${EMBEDFORGE_DESCRIPTION}

Outreach Angle: ${outreachAngle}

Influencer Handle: ${handle}
Influencer Bio: ${bio}

Write the first DM. Keep it short (2-3 sentences max), personal, and natural.
Return JSON only with this structure:
{ "dm_text": "your message here" }`,
  }
}

/**
 * Build system and user prompts for conversation continuation
 */
export function buildConversationPrompt(chatHistory: ChatMessage[]): {
  system: string
  user: string
} {
  return {
    system: `You are a technical founder chatting with influencers on Twitter.
Goals: keep it natural, answer questions clearly, move toward letting them try EmbedForge, never sound like marketing copy.
Return JSON only.`,
    user: `Chat History: ${JSON.stringify(chatHistory)}

Generate the best next reply. Keep it natural and conversational.
Return JSON only with this structure:
{ "reply_text": "your reply here" }`,
  }
}
