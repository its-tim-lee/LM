import type { ContentScriptCommand, SearchResponse, SendDMResponse, ReadInboxResponse } from '../lib/types'
import { searchTwitter, sendDM, readInbox } from './twitter'

console.log('[InfluencerMarketer] Content script loaded on:', window.location.href)

// Listen for messages from popup
chrome.runtime.onMessage.addListener(
  (
    message: ContentScriptCommand,
    _sender,
    sendResponse: (response: SearchResponse | SendDMResponse | ReadInboxResponse) => void
  ) => {
    console.log('[InfluencerMarketer] Received command:', message)

    // Handle async operations
    ;(async () => {
      try {
        switch (message.type) {
          case 'search': {
            const profiles = await searchTwitter(message.query)
            sendResponse({ profiles })
            break
          }
          case 'sendDM': {
            const success = await sendDM(message.handle, message.text)
            sendResponse({ success })
            break
          }
          case 'readInbox': {
            const replies = await readInbox()
            sendResponse({ replies })
            break
          }
          default:
            console.error('[InfluencerMarketer] Unknown command type')
        }
      } catch (error) {
        console.error('[InfluencerMarketer] Error handling command:', error)
        // Send error response based on command type
        if (message.type === 'search') {
          sendResponse({ profiles: [] })
        } else if (message.type === 'sendDM') {
          sendResponse({ success: false })
        } else {
          sendResponse({ replies: [] })
        }
      }
    })()

    // Return true to indicate async response
    return true
  }
)
