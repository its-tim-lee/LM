import type { Profile, Reply } from '../lib/types'

/**
 * Helper function to wait for a specified time
 */
function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Helper function to wait for an element to appear
 */
async function waitForElement(
  selector: string,
  timeout = 10000
): Promise<Element | null> {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const el = document.querySelector(selector)
    if (el) return el
    await wait(100)
  }
  return null
}

/**
 * Scrape profiles from the current Twitter search results page
 */
export function scrapeProfiles(): Profile[] {
  const profiles: Profile[] = []

  // Twitter user cells in search results
  // These selectors target the People tab search results
  const userCells = document.querySelectorAll('[data-testid="UserCell"]')

  userCells.forEach(cell => {
    try {
      // Handle: look for the @username link
      const handleEl = cell.querySelector('a[href^="/"][tabindex="-1"]')
      const handleText = handleEl?.textContent?.trim() || ''
      const handle = handleText.startsWith('@') ? handleText : `@${handleText}`

      // Display name: first link in the cell usually has the name
      const nameEl = cell.querySelector('a[href^="/"] span')
      const display_name = nameEl?.textContent?.trim() || ''

      // Bio: look for the description text
      const bioEl = cell.querySelector('[data-testid="UserDescription"]')
      const bio = bioEl?.textContent?.trim() || ''

      // Follower count: this is harder to get from search results
      // Often shown as "Xk followers" - we'll try to parse it
      const followerText = cell.textContent || ''
      const followerMatch = followerText.match(/(\d+(?:\.\d+)?[KkMm]?)\s*[Ff]ollowers?/)
      let follower_count = 0
      if (followerMatch) {
        const numStr = followerMatch[1].toLowerCase()
        if (numStr.includes('k')) {
          follower_count = parseFloat(numStr) * 1000
        } else if (numStr.includes('m')) {
          follower_count = parseFloat(numStr) * 1000000
        } else {
          follower_count = parseInt(numStr, 10)
        }
      }

      if (handle && handle !== '@') {
        profiles.push({
          handle,
          display_name,
          bio,
          follower_count,
        })
      }
    } catch (e) {
      console.error('[Twitter] Error scraping profile:', e)
    }
  })

  console.log('[Twitter] Scraped profiles:', profiles)
  return profiles
}

/**
 * Navigate to Twitter search and execute a search query
 * Returns scraped profiles from the People tab
 */
export async function searchTwitter(query: string): Promise<Profile[]> {
  console.log('[Twitter] Searching for:', query)

  // Navigate to search URL with People filter
  const searchUrl = `https://twitter.com/search?q=${encodeURIComponent(query)}&f=user`
  window.location.href = searchUrl

  // Wait for page to load and results to appear
  await wait(3000)
  await waitForElement('[data-testid="UserCell"]', 15000)

  // Give a bit more time for all results to render
  await wait(1000)

  // Scroll down to load more results
  window.scrollTo(0, document.body.scrollHeight / 2)
  await wait(1000)

  return scrapeProfiles()
}

/**
 * Send a DM to a specific user
 */
export async function sendDM(handle: string, text: string): Promise<boolean> {
  console.log('[Twitter] Sending DM to:', handle, text)

  try {
    // Clean handle (remove @ if present)
    const cleanHandle = handle.replace('@', '')

    // Go to their profile and click message
    const profileUrl = `https://twitter.com/${cleanHandle}`
    window.location.href = profileUrl

    await wait(2000)
    await waitForElement('[data-testid="sendDMFromProfile"]', 10000)

    // Click the message button on profile
    const msgButton = document.querySelector('[data-testid="sendDMFromProfile"]') as HTMLElement
    if (msgButton) {
      msgButton.click()
      await wait(1500)
    }

    // Wait for DM compose modal
    const dmInput = await waitForElement('[data-testid="dmComposerTextInput"]', 10000) as HTMLElement
    if (!dmInput) {
      console.error('[Twitter] Could not find DM input')
      return false
    }

    // Focus and type the message
    dmInput.focus()
    await wait(200)

    // Use execCommand to input text (more reliable than setting value)
    document.execCommand('insertText', false, text)
    await wait(500)

    // Click send button
    const sendButton = document.querySelector('[data-testid="dmComposerSendButton"]') as HTMLElement
    if (sendButton) {
      sendButton.click()
      await wait(1000)
      console.log('[Twitter] DM sent successfully')
      return true
    }

    console.error('[Twitter] Could not find send button')
    return false
  } catch (e) {
    console.error('[Twitter] Error sending DM:', e)
    return false
  }
}

/**
 * Read recent messages from the DM inbox
 */
export async function readInbox(): Promise<Reply[]> {
  console.log('[Twitter] Reading inbox')

  try {
    // Navigate to messages
    window.location.href = 'https://twitter.com/messages'

    await wait(2000)
    await waitForElement('[data-testid="conversation"]', 10000)

    const replies: Reply[] = []

    // Get all conversation previews
    const conversations = document.querySelectorAll('[data-testid="conversation"]')

    conversations.forEach(convo => {
      try {
        // Get the handle from the conversation
        const handleEl = convo.querySelector('span[dir="ltr"]')
        const handle = handleEl?.textContent?.trim() || ''

        // Get the last message preview
        const messageEl = convo.querySelector('[data-testid="conversationPreviewText"]')
        const text = messageEl?.textContent?.trim() || ''

        // Get timestamp if available
        const timeEl = convo.querySelector('time')
        const timestamp = timeEl ? new Date(timeEl.getAttribute('datetime') || '').getTime() : Date.now()

        if (handle && text) {
          replies.push({
            handle: handle.startsWith('@') ? handle : `@${handle}`,
            text,
            timestamp,
          })
        }
      } catch (e) {
        console.error('[Twitter] Error reading conversation:', e)
      }
    })

    console.log('[Twitter] Read replies:', replies)
    return replies
  } catch (e) {
    console.error('[Twitter] Error reading inbox:', e)
    return []
  }
}
