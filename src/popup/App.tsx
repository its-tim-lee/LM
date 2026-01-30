import { useState, useEffect, useCallback } from 'react'
import type { Campaign, Influencer, CampaignStep } from '../lib/types'
import { getCampaign, saveCampaign, clearCampaign, createCampaign } from '../lib/storage'
import { EMBEDFORGE_DESCRIPTION } from '../lib/constants'
import { runCampaign } from '../lib/workflow'
import './App.css'

// Step labels for display
const STEP_LABELS: Record<CampaignStep, string> = {
  idle: 'Ready',
  planning: 'Planning campaign...',
  searching: 'Searching Twitter...',
  scoring: 'Scoring profiles...',
  drafting: 'Drafting DMs...',
  sending: 'Sending DMs...',
  listening: 'Checking inbox...',
  replying: 'Sending replies...',
  done: 'Complete!',
}

// Status badge colors
function getStatusColor(status: Influencer['status']): string {
  switch (status) {
    case 'raw': return '#888'
    case 'scored': return '#f59e0b'
    case 'selected': return '#3b82f6'
    case 'drafted': return '#8b5cf6'
    case 'sent': return '#10b981'
    case 'replied': return '#06b6d4'
    default: return '#888'
  }
}

export default function App() {
  const [goal, setGoal] = useState('')
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Load campaign on mount
  useEffect(() => {
    getCampaign().then(setCampaign)
  }, [])

  // Subscribe to storage changes
  useEffect(() => {
    const listener = (changes: { [key: string]: chrome.storage.StorageChange }) => {
      if (changes.influencer_campaign) {
        const newValue = changes.influencer_campaign.newValue
        if (newValue && typeof newValue === 'object' && 'user_goal' in newValue) {
          setCampaign(newValue as Campaign)
        } else {
          setCampaign(null)
        }
      }
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }, [])

  // Start campaign
  const handleGo = useCallback(async () => {
    if (!goal.trim()) return

    setError(null)
    setIsRunning(true)

    try {
      // Create and save new campaign
      const newCampaign = createCampaign(goal.trim(), EMBEDFORGE_DESCRIPTION)
      await saveCampaign(newCampaign)
      setCampaign(newCampaign)

      // Run the campaign workflow
      await runCampaign(goal.trim())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
      console.error('[Popup] Campaign error:', e)
    } finally {
      setIsRunning(false)
    }
  }, [goal])

  // Clear campaign
  const handleClear = useCallback(async () => {
    await clearCampaign()
    setCampaign(null)
    setGoal('')
    setError(null)
  }, [])

  // Calculate progress
  const totalInfluencers = campaign?.influencers.length ?? 0
  const selectedCount = campaign?.influencers.filter(i => 
    ['selected', 'drafted', 'sent', 'replied'].includes(i.status)
  ).length ?? 0
  const sentCount = campaign?.influencers.filter(i => 
    ['sent', 'replied'].includes(i.status)
  ).length ?? 0

  return (
    <div className="popup">
      <h1>Influencer Marketer</h1>

      {/* Goal Input */}
      <div className="input-section">
        <textarea
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
          placeholder="Enter your outreach goal, e.g. 'Find AI/ML developers who might try EmbedForge'"
          disabled={isRunning}
          rows={3}
        />
        <div className="button-row">
          <button 
            onClick={handleGo} 
            disabled={isRunning || !goal.trim()}
            className="primary"
          >
            {isRunning ? 'Running...' : 'Go'}
          </button>
          {campaign && (
            <button onClick={handleClear} disabled={isRunning}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error">
          {error}
        </div>
      )}

      {/* Status Display */}
      {campaign && (
        <div className="status-section">
          <div className="status-line">
            <span className="step-label">{STEP_LABELS[campaign.step]}</span>
          </div>
          <div className="progress-stats">
            <span>Profiles: {totalInfluencers}</span>
            <span>Selected: {selectedCount}</span>
            <span>Sent: {sentCount}</span>
          </div>
        </div>
      )}

      {/* Influencer List */}
      {campaign && campaign.influencers.length > 0 && (
        <div className="influencer-list">
          <h2>Influencers</h2>
          {campaign.influencers.map((inf) => (
            <div key={inf.handle} className="influencer-item">
              <div className="influencer-header">
                <span className="handle">{inf.handle}</span>
                {inf.score !== undefined && (
                  <span className="score">{(inf.score * 100).toFixed(0)}%</span>
                )}
                <span 
                  className="status-badge"
                  style={{ backgroundColor: getStatusColor(inf.status) }}
                >
                  {inf.status}
                </span>
              </div>
              {inf.display_name && (
                <div className="display-name">{inf.display_name}</div>
              )}
              {inf.reason && (
                <div className="reason">{inf.reason}</div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Plan Display */}
      {campaign?.plan && (
        <div className="plan-section">
          <h2>Campaign Plan</h2>
          <div className="plan-item">
            <strong>Outreach Angle:</strong> {campaign.plan.outreach_angle}
          </div>
          <div className="plan-item">
            <strong>Search Queries:</strong>
            <ul>
              {campaign.plan.search_queries.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
