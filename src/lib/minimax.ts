import { MINIMAX_API_KEY, MINIMAX_API_URL, MINIMAX_MODEL } from './constants'

interface MiniMaxMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface MiniMaxResponse {
  choices: Array<{
    message: {
      content: string
    }
  }>
}

/**
 * Call MiniMax Chat API with system and user prompts
 * Returns parsed JSON response
 */
export async function callMiniMax<T>(
  systemPrompt: string,
  userPrompt: string
): Promise<T> {
  const messages: MiniMaxMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ]

  console.log('[MiniMax] Calling API with:', { systemPrompt, userPrompt })

  const response = await fetch(MINIMAX_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${MINIMAX_API_KEY}`,
    },
    body: JSON.stringify({
      model: MINIMAX_MODEL,
      messages,
      temperature: 0.7,
      max_tokens: 2048,
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    console.error('[MiniMax] API error:', errorText)
    throw new Error(`MiniMax API error: ${response.status} ${errorText}`)
  }

  const data: MiniMaxResponse = await response.json()
  const content = data.choices[0]?.message?.content

  if (!content) {
    throw new Error('MiniMax returned empty response')
  }

  console.log('[MiniMax] Raw response:', content)

  // Parse JSON from response (handle potential markdown code blocks)
  let jsonStr = content.trim()
  if (jsonStr.startsWith('```json')) {
    jsonStr = jsonStr.slice(7)
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.slice(3)
  }
  if (jsonStr.endsWith('```')) {
    jsonStr = jsonStr.slice(0, -3)
  }
  jsonStr = jsonStr.trim()

  try {
    const parsed = JSON.parse(jsonStr) as T
    console.log('[MiniMax] Parsed response:', parsed)
    return parsed
  } catch (e) {
    console.error('[MiniMax] Failed to parse JSON:', jsonStr)
    throw new Error(`Failed to parse MiniMax response as JSON: ${e}`)
  }
}
