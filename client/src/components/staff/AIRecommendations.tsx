import { useState } from 'react';
import { getAIRecommendations } from '../../services/api';

/**
 * CrowdShield — AI Recommendations (MD3 Styled)
 * Google-quality AI analysis dashboard with priority indicators.
 */
export default function AIRecommendations() {
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAIRecommendations();
      setRecommendations(result.recommendations);
      setGeneratedAt(result.generatedAt);
    } catch (err: any) {
      setError(err.message || 'Failed to generate recommendations');
    } finally {
      setLoading(false);
    }
  };

  const currentStatusClass = (index: number) => {
    if (index === 0) return 'status-critical';
    if (index === 1) return 'status-crowded';
    return 'status-clear';
  };

  return (
    <div className="ai-recommendations" aria-label="AI staff recommendations">
      <div className="md-card ai-recommendations__header" style={{ padding: '24px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
          <div className="logo-icon" style={{ background: 'var(--md-tertiary)', borderRadius: '12px' }}>
            <span className="material-symbols-outlined">auto_awesome</span>
          </div>
          <div style={{ flex: 1 }}>
            <h3 className="section-title">CrowdShield Intelligent Analysis</h3>
            <p className="section-subtitle">
              Gemini analyzes live zone data, occupancy trends, and active alerts
              to generate actionable crowd management protocols.
            </p>
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
              <span className="status-badge status-badge--sm" style={{ background: 'var(--md-surface-2)', color: 'var(--md-on-surface-variant)' }}>Gemini 1.5 Flash</span>
              <span className="status-badge status-badge--sm" style={{ background: 'var(--md-surface-2)', color: 'var(--md-on-surface-variant)' }}>Live Telemetry</span>
            </div>
          </div>
          <button
            className="btn-filled"
            style={{ background: 'var(--md-tertiary)', color: 'white' }}
            onClick={handleGenerate}
            disabled={loading}
          >
            <span className="material-symbols-outlined">analytics</span>
            {loading ? 'Analyzing...' : 'Generate Reports'}
          </button>
        </div>
      </div>

      {error && (
        <div className="login-error" style={{ marginBottom: '20px' }}>
          <span className="material-symbols-outlined">warning</span> {error}
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="ai-rec-list" aria-live="polite">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', padding: '0 4px' }}>
            <span style={{ font: 'var(--md-label-lg)', color: 'var(--md-on-surface-variant)' }}>
              Latest Insights {generatedAt && `• ${new Date(generatedAt).toLocaleTimeString()}`}
            </span>
            <span style={{ font: 'var(--md-label-lg)', color: 'var(--md-primary)' }}>{recommendations.length} items</span>
          </div>
          {recommendations.map((rec, index) => (
            <div key={index} className="ai-rec-item">
              <div className="ai-rec-num" style={{ background: index < 2 ? 'var(--md-error-container)' : 'var(--md-primary-container)' }}>
                {index + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '4px' }}>
                  <span className={`status-badge status-badge--sm ${currentStatusClass(index)}`}>
                    {index === 0 ? 'CRITICAL' : index === 1 ? 'HIGH PRIORITY' : 'ADVISORY'}
                  </span>
                </div>
                {rec}
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && recommendations.length === 0 && (
        <div className="md-card" style={{ padding: '64px', textAlign: 'center', opacity: 0.6 }}>
          <span className="material-symbols-outlined" style={{ fontSize: '48px', color: 'var(--md-outline)', marginBottom: '16px' }}>
            cloud_download
          </span>
          <p className="section-subtitle">Select generate to pull live AI recommendations.</p>
        </div>
      )}
    </div>
  );
}
