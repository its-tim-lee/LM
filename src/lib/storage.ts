import type { Campaign } from './types'

const STORAGE_KEY = 'influencer_campaign'

/**
 * Get the current campaign from chrome.storage.local
 */
export async function getCampaign(): Promise<Campaign | null> {
  const result = await chrome.storage.local.get(STORAGE_KEY)
  const campaign = result[STORAGE_KEY]
  if (campaign && typeof campaign === 'object' && 'user_goal' in campaign) {
    return campaign as Campaign
  }
  return null
}

/**
 * Save the campaign to chrome.storage.local
 */
export async function saveCampaign(campaign: Campaign): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: campaign })
}

/**
 * Clear the campaign from chrome.storage.local
 */
export async function clearCampaign(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEY)
}

/**
 * Create a new campaign with default values
 */
export function createCampaign(userGoal: string, product: string): Campaign {
  return {
    user_goal: userGoal,
    product,
    created_at: Date.now(),
    step: 'idle',
    influencers: [],
  }
}
