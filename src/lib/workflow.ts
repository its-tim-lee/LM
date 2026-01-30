import type { 
  Campaign, 
  CampaignPlan, 
  Profile, 
  Influencer, 
  ScoreResult,
  SearchResponse,
  SendDMResponse,
  ReadInboxResponse,
  ContentScriptCommand 
} from './types'
import { getCampaign, saveCampaign, createCampaign } from './storage'
import { callMiniMax } from './minimax'
import { 
  buildCampaignPlannerPrompt, 
  buildScorerPrompt, 
  buildDMWriterPrompt, 
  buildConversationPrompt 
} from './prompts'
import { EMBEDFORGE_DESCRIPTION } from './constants'

/**
 * Send a command to the content script on the active tab
 */
async function sendToContentScript<T>(command: ContentScriptCommand): Promise<T> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  
  if (!tab?.id) {
    throw new Error('No active tab found. Please open Twitter first.')
  }

  // Check if we're on Twitter
  if (!tab.url?.includes('twitter.com') && !tab.url?.includes('x.com')) {
    throw new Error('Please navigate to Twitter first.')
  }

  console.log('[Workflow] Sending command to content script:', command)
  
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tab.id!, command, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message))
      } else {
        resolve(response as T)
      }
    })
  })
}

/**
 * Update campaign step and save
 */
async function updateStep(step: Campaign['step']): Promise<Campaign> {
  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')
  
  campaign.step = step
  await saveCampaign(campaign)
  console.log('[Workflow] Step updated to:', step)
  return campaign
}

/**
 * Update campaign and save
 */
async function updateCampaign(updates: Partial<Campaign>): Promise<Campaign> {
  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')
  
  Object.assign(campaign, updates)
  await saveCampaign(campaign)
  return campaign
}

/**
 * Step 1: Planning - Call MiniMax to generate campaign plan
 */
async function stepPlanning(goal: string): Promise<CampaignPlan> {
  console.log('[Workflow] Step: Planning')
  await updateStep('planning')

  const prompt = buildCampaignPlannerPrompt(goal)
  const plan = await callMiniMax<CampaignPlan>(prompt.system, prompt.user)

  await updateCampaign({ plan })
  console.log('[Workflow] Plan generated:', plan)
  return plan
}

/**
 * Step 2: Searching - Execute search queries and collect profiles
 */
async function stepSearching(plan: CampaignPlan): Promise<Profile[]> {
  console.log('[Workflow] Step: Searching')
  await updateStep('searching')

  const allProfiles: Profile[] = []
  const seenHandles = new Set<string>()

  for (const query of plan.search_queries) {
    console.log('[Workflow] Executing search:', query)
    
    const response = await sendToContentScript<SearchResponse>({
      type: 'search',
      query,
    })

    // Deduplicate by handle
    for (const profile of response.profiles) {
      if (!seenHandles.has(profile.handle)) {
        seenHandles.add(profile.handle)
        allProfiles.push(profile)
      }
    }

    // Small delay between searches
    await new Promise(r => setTimeout(r, 2000))
  }

  // Convert profiles to influencers with 'raw' status
  const influencers: Influencer[] = allProfiles.map(p => ({
    ...p,
    status: 'raw',
    chat_history: [],
  }))

  await updateCampaign({ influencers })
  console.log('[Workflow] Collected profiles:', influencers.length)
  return allProfiles
}

/**
 * Step 3: Scoring - Call MiniMax to score profiles
 */
async function stepScoring(profiles: Profile[], idealInfluencer: string): Promise<void> {
  console.log('[Workflow] Step: Scoring')
  await updateStep('scoring')

  const prompt = buildScorerPrompt(profiles, idealInfluencer)
  const scores = await callMiniMax<ScoreResult[]>(prompt.system, prompt.user)

  // Update campaign with scores
  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')

  // Apply scores to influencers
  for (const score of scores) {
    const influencer = campaign.influencers.find(i => i.handle === score.handle)
    if (influencer) {
      influencer.score = score.score
      influencer.reason = score.reason
      influencer.status = 'scored'
    }
  }

  // Select top 3 by score
  const sortedInfluencers = [...campaign.influencers]
    .filter(i => i.score !== undefined)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))

  const topCount = Math.min(3, sortedInfluencers.length)
  for (let i = 0; i < topCount; i++) {
    const topInfluencer = sortedInfluencers[i]
    const campaignInfluencer = campaign.influencers.find(inf => inf.handle === topInfluencer.handle)
    if (campaignInfluencer) {
      campaignInfluencer.status = 'selected'
    }
  }

  await saveCampaign(campaign)
  console.log('[Workflow] Scoring complete, selected:', topCount)
}

/**
 * Step 4: Drafting - Call MiniMax to draft DMs for selected influencers
 */
async function stepDrafting(outreachAngle: string): Promise<void> {
  console.log('[Workflow] Step: Drafting')
  await updateStep('drafting')

  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')

  const selectedInfluencers = campaign.influencers.filter(i => i.status === 'selected')

  for (const influencer of selectedInfluencers) {
    console.log('[Workflow] Drafting DM for:', influencer.handle)
    
    const prompt = buildDMWriterPrompt(influencer.handle, influencer.bio, outreachAngle)
    const result = await callMiniMax<{ dm_text: string }>(prompt.system, prompt.user)

    influencer.dm_text = result.dm_text
    influencer.chat_history.push({
      role: 'assistant',
      content: result.dm_text,
    })
    influencer.status = 'drafted'
  }

  await saveCampaign(campaign)
  console.log('[Workflow] Drafting complete')
}

/**
 * Step 5: Sending - Send DMs via content script
 */
async function stepSending(): Promise<void> {
  console.log('[Workflow] Step: Sending')
  await updateStep('sending')

  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')

  const draftedInfluencers = campaign.influencers.filter(i => i.status === 'drafted')

  for (const influencer of draftedInfluencers) {
    if (!influencer.dm_text) continue

    console.log('[Workflow] Sending DM to:', influencer.handle)
    
    const response = await sendToContentScript<SendDMResponse>({
      type: 'sendDM',
      handle: influencer.handle,
      text: influencer.dm_text,
    })

    if (response.success) {
      influencer.status = 'sent'
      influencer.sent_at = Date.now()
    }

    // Delay between DMs
    await new Promise(r => setTimeout(r, 3000))
  }

  await saveCampaign(campaign)
  console.log('[Workflow] Sending complete')
}

/**
 * Step 6: Listening - Read inbox for replies
 */
async function stepListening(): Promise<boolean> {
  console.log('[Workflow] Step: Listening')
  await updateStep('listening')

  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')

  const response = await sendToContentScript<ReadInboxResponse>({
    type: 'readInbox',
  })

  let hasNewReplies = false
  const sentInfluencers = campaign.influencers.filter(i => i.status === 'sent')

  for (const reply of response.replies) {
    const influencer = sentInfluencers.find(i => 
      i.handle.toLowerCase() === reply.handle.toLowerCase()
    )
    
    if (influencer) {
      influencer.chat_history.push({
        role: 'user',
        content: reply.text,
      })
      influencer.status = 'replied'
      hasNewReplies = true
    }
  }

  await saveCampaign(campaign)
  console.log('[Workflow] Listening complete, new replies:', hasNewReplies)
  return hasNewReplies
}

/**
 * Step 7: Replying - Send AI-generated replies to replied influencers
 */
async function stepReplying(): Promise<void> {
  console.log('[Workflow] Step: Replying')
  await updateStep('replying')

  const campaign = await getCampaign()
  if (!campaign) throw new Error('No campaign found')

  const repliedInfluencers = campaign.influencers.filter(i => i.status === 'replied')

  for (const influencer of repliedInfluencers) {
    console.log('[Workflow] Generating reply for:', influencer.handle)
    
    const prompt = buildConversationPrompt(influencer.chat_history)
    const result = await callMiniMax<{ reply_text: string }>(prompt.system, prompt.user)

    // Add our reply to chat history
    influencer.chat_history.push({
      role: 'assistant',
      content: result.reply_text,
    })

    // Send the reply
    const response = await sendToContentScript<SendDMResponse>({
      type: 'sendDM',
      handle: influencer.handle,
      text: result.reply_text,
    })

    if (response.success) {
      console.log('[Workflow] Reply sent to:', influencer.handle)
    }

    // Delay between replies
    await new Promise(r => setTimeout(r, 3000))
  }

  await saveCampaign(campaign)
  console.log('[Workflow] Replying complete')
}

/**
 * Main workflow: Run the full campaign
 */
export async function runCampaign(goal: string): Promise<void> {
  console.log('[Workflow] Starting campaign with goal:', goal)

  try {
    // Create initial campaign
    const campaign = createCampaign(goal, EMBEDFORGE_DESCRIPTION)
    await saveCampaign(campaign)

    // Step 1: Planning
    const plan = await stepPlanning(goal)

    // Step 2: Searching
    const profiles = await stepSearching(plan)

    if (profiles.length === 0) {
      console.log('[Workflow] No profiles found, ending campaign')
      await updateStep('done')
      return
    }

    // Step 3: Scoring
    await stepScoring(profiles, plan.ideal_influencer)

    // Step 4: Drafting
    await stepDrafting(plan.outreach_angle)

    // Step 5: Sending
    await stepSending()

    // Step 6: Listening (check for replies)
    const hasReplies = await stepListening()

    // Step 7: Replying (if we got replies)
    if (hasReplies) {
      await stepReplying()
    }

    // Done!
    await updateStep('done')
    console.log('[Workflow] Campaign complete!')

  } catch (error) {
    console.error('[Workflow] Campaign error:', error)
    throw error
  }
}
