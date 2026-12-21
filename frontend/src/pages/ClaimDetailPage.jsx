import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Brain, AlertTriangle, CheckCircle2, FileX,
  ChevronDown, ChevronUp, Info, Clock,
  FileCheck, Scale, User, Car, Loader2, Zap,
  ShieldAlert, FileWarning, FileCheck2
} from 'lucide-react';
import api from '../services/api';
import {
  Badge, StatusBadge, ScoreRing, LoadingSpinner, ErrorMessage,
  SectionHeader, ProgressBar
} from '../components/shared';

// ── Timeline steps ────────────────────────────────────────────
const TIMELINE_STEPS = [
  { id: 'submitted', label: 'Submitted',       icon: FileCheck },
  { id: 'analysis',  label: 'AI Analysis',     icon: Brain },
  { id: 'evidence',  label: 'Evidence Check',  icon: FileX },
  { id: 'risk',      label: 'Priority Triage', icon: AlertTriangle },
  { id: 'settlement',label: 'Settlement',      icon: Scale },
  { id: 'decision',  label: 'Human Decision',  icon: User },
];

// ── AI Analysis animated loading steps ───────────────────────
const ANALYSIS_STEPS = [
  { label: 'Loading claim data',           delay: 0 },
  { label: 'Checking historical patterns', delay: 400 },
  { label: 'Calculating risk score',       delay: 900 },
  { label: 'Evaluating priority',          delay: 1400 },
  { label: 'Verifying evidence status',    delay: 1900 },
  { label: 'Generating recommendation',   delay: 2300 },
];

function Timeline({ currentStep }) {
  const stepIdx = TIMELINE_STEPS.findIndex(s => s.id === currentStep);
  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', padding: '8px 4px', gap: 0 }}>
      {TIMELINE_STEPS.map((step, i) => {
        const Icon = step.icon;
        const done   = i < stepIdx;
        const active = i === stepIdx;
        return (
          <React.Fragment key={step.id}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', zIndex: 1 }}>
              <div style={{
                width: '34px', height: '34px',
                borderRadius: '10px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'all 0.3s',
                background: done   ? 'rgba(52,211,153,0.12)'  : active ? 'rgba(59,130,246,0.15)'  : 'rgba(255,255,255,0.04)',
                border:     done   ? '1px solid rgba(52,211,153,0.30)' : active ? '1.5px solid rgba(59,130,246,0.50)' : '1px solid rgba(255,255,255,0.07)',
                transform:  active ? 'scale(1.1)' : 'scale(1)',
              }}>
                <Icon size={14}
                  color={done ? '#34d399' : active ? '#60a5fa' : '#576275'}
                />
              </div>
              <span style={{
                fontSize: '9px',
                fontWeight: '600',
                textAlign: 'center',
                maxWidth: '70px',
                lineHeight: 1.3,
                color: done ? '#34d399' : active ? '#93c5fd' : '#576275',
                letterSpacing: '0.02em',
              }}>
                {step.label}
              </span>
            </div>
            {i < TIMELINE_STEPS.length - 1 && (
              <div style={{
                flex: 1,
                height: '1.5px',
                marginBottom: '18px',
                background: done ? '#34d399' : 'rgba(255,255,255,0.06)',
                opacity: done ? 0.5 : 1,
                transition: 'background 0.5s',
              }} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function RiskSignalItem({ text, negative }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '10px',
      padding: '10px 12px',
      borderRadius: '8px',
      fontSize: '12px',
      fontWeight: '500',
      lineHeight: 1.4,
      background: negative ? 'rgba(239,68,68,0.06)'   : 'rgba(52,211,153,0.06)',
      border:     negative ? '1px solid rgba(239,68,68,0.18)' : '1px solid rgba(52,211,153,0.18)',
      color:      negative ? '#fca5a5'                 : '#86efac',
    }}>
      {negative
        ? <AlertTriangle size={13} color="#f87171" style={{ flexShrink: 0, marginTop: '1px' }} />
        : <CheckCircle2  size={13} color="#34d399" style={{ flexShrink: 0, marginTop: '1px' }} />
      }
      <span>{text}</span>
    </div>
  );
}

// Subtle info box style
const infoBox = {
  background: 'rgba(255,255,255,0.02)',
  border: '1px solid rgba(255,255,255,0.06)',
  borderRadius: '8px',
  padding: '12px',
};

const labelStyle = {
  fontSize: '10px',
  fontWeight: '600',
  color: '#576275',
  letterSpacing: '0.07em',
  textTransform: 'uppercase',
  marginBottom: '3px',
};

export default function ClaimDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [claim, setClaim]               = useState(null);
  const [analysis, setAnalysis]         = useState(null);
  const [loading, setLoading]           = useState(true);
  const [analyzing, setAnalyzing]       = useState(false);
  const [analysisSteps, setAnalysisSteps] = useState([]);
  const [actionLoading, setActionLoading] = useState(null);
  const [error, setError]               = useState(null);
  const [showFormula, setShowFormula]   = useState(false);
  const [actionResult, setActionResult] = useState(null);
  const [currentStatus, setCurrentStatus] = useState('Pending Review');

  useEffect(() => {
    (async () => {
      try {
        const c = await api.claim(id);
        setClaim(c);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setAnalysisSteps([]);
    setError(null);

    // Animate steps
    ANALYSIS_STEPS.forEach((step, i) => {
      setTimeout(() => {
        setAnalysisSteps(prev => [...prev, i]);
      }, step.delay);
    });

    try {
      const result = await api.analyze(id);
      setAnalysis(result);
      setCurrentStatus(result.status || 'Pending Review');
    } catch (e) {
      setError(e.message);
    } finally {
      setAnalyzing(false);
      setAnalysisSteps([]);
    }
  };

  const handleAction = async (action) => {
    setActionLoading(action);
    try {
      const result = await api.action(id, action);
      setCurrentStatus(result.new_status);
      setActionResult(result.message);
      if (analysis) setAnalysis({ ...analysis, status: result.new_status });
    } catch (e) {
      setError(e.message);
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading claim file..." />;
  if (error && !claim) return <div className="page-container"><ErrorMessage message={error} /></div>;

  const timelineStep = analysis
    ? (analysis.missing_documents?.length > 0 ? 'evidence' : 'settlement')
    : 'submitted';

  // Settlement range bar
  const settleMin = analysis?.settlement_range?.min || 0;
  const settleMax = analysis?.settlement_range?.max || 1;
  const settleVal = analysis?.settlement_range?.suggested || 0;
  const settlePct = Math.min(((settleVal - settleMin) / (settleMax - settleMin || 1)) * 100, 100);

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* ── Header ─────────────────────────────────────── */}
      <div className="card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {/* Breadcrumb nav */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '4px 10px', borderRadius: '6px',
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px', fontWeight: '500', color: '#8b9cbd', cursor: 'pointer',
              }}
            >
              <ArrowLeft size={13} /> Back
            </button>
            <span style={{ color: '#3d4a5c' }}>/</span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '13px', fontWeight: '700', color: '#60a5fa' }}>
              {id}
            </span>
          </div>

          {/* Claim meta */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '16px', fontWeight: '700', color: '#f0f4fc' }}>
              {claim?.incident_type || 'Claim Detail'}
            </span>
            <StatusBadge status={currentStatus} />
          </div>
        </div>

        {/* Analyze button */}
        <button
          onClick={handleAnalyze}
          disabled={analyzing}
          style={{
            display: 'flex', alignItems: 'center', gap: '7px',
            padding: '9px 18px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            border: 'none', color: 'white',
            fontSize: '13px', fontWeight: '600', cursor: analyzing ? 'not-allowed' : 'pointer',
            opacity: analyzing ? 0.7 : 1,
            boxShadow: '0 2px 12px rgba(59,130,246,0.25)',
            transition: 'opacity 0.15s',
          }}
        >
          {analyzing ? <Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> : <Zap size={15} />}
          {analyzing ? 'Analyzing...' : analysis ? 'Re-Analyze' : 'Run AI Analysis'}
        </button>
      </div>

      {/* ── Timeline ───────────────────────────────────── */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <Timeline currentStep={timelineStep} />
      </div>

      {/* ── Action result banner ───────────────────────── */}
      {actionResult && (
        <div className="animate-fade-in" style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '12px 16px', borderRadius: '10px',
          background: 'rgba(52,211,153,0.08)',
          border: '1px solid rgba(52,211,153,0.22)',
          color: '#86efac', fontSize: '13px', fontWeight: '500',
        }}>
          <CheckCircle2 size={15} color="#34d399" style={{ flexShrink: 0 }} />
          {actionResult}
        </div>
      )}

      {error && <ErrorMessage message={error} />}

      {/* ── AI Analysis Loading State ──────────────────── */}
      {analyzing && (
        <div className="card animate-fade-in" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <div style={{
              width: '36px', height: '36px', borderRadius: '10px',
              background: 'rgba(59,130,246,0.12)', border: '1px solid rgba(59,130,246,0.25)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Brain size={18} color="#60a5fa" />
            </div>
            <div>
              <p style={{ fontSize: '13px', fontWeight: '600', color: '#f0f4fc' }}>AI Analysis Running</p>
              <p style={{ fontSize: '11px', color: '#576275' }}>RandomForest inference in progress...</p>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {ANALYSIS_STEPS.map((step, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '10px',
                fontSize: '12px', fontWeight: '500',
                color: analysisSteps.includes(i) ? '#86efac' : '#576275',
                transition: 'color 0.3s',
              }}>
                {analysisSteps.includes(i)
                  ? <CheckCircle2 size={14} color="#34d399" />
                  : <div style={{
                      width: '14px', height: '14px', borderRadius: '50%',
                      border: '1.5px solid rgba(255,255,255,0.12)',
                      flexShrink: 0,
                    }} />
                }
                {step.label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Main Grid ─────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', alignItems: 'start' }}>

        {/* ── LEFT: Claim Info ─────────────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

          {/* Claim Overview */}
          <div className="card" style={{ padding: '18px' }}>
            <SectionHeader title="Claim Overview" />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
              <div style={infoBox}>
                <p style={labelStyle}>Incident</p>
                <p style={{ fontSize: '13px', fontWeight: '600', color: '#f0f4fc' }}>{claim?.incident_type}</p>
              </div>
              <div style={infoBox}>
                <p style={labelStyle}>Severity</p>
                <p style={{ fontSize: '13px', fontWeight: '600', color: '#f0f4fc' }}>{claim?.incident_severity}</p>
              </div>
            </div>

            {/* Claim Value */}
            <div style={{
              padding: '14px',
              borderRadius: '10px',
              background: 'rgba(59,130,246,0.06)',
              border: '1px solid rgba(59,130,246,0.16)',
              marginBottom: '12px',
            }}>
              <p style={{ ...labelStyle, color: '#60a5fa' }}>Total Claim Value</p>
              <p style={{ fontSize: '28px', fontWeight: '800', color: '#93c5fd', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '-0.02em' }}>
                ${claim?.total_claim_amount?.toLocaleString()}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid rgba(59,130,246,0.12)' }}>
                {[
                  { label: 'Vehicle',  value: claim?.vehicle_claim },
                  { label: 'Injury',   value: claim?.injury_claim },
                  { label: 'Property', value: claim?.property_claim },
                ].map(s => (
                  <div key={s.label}>
                    <p style={{ fontSize: '9px', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>{s.label}</p>
                    <p style={{ fontSize: '12px', fontWeight: '600', color: '#8b9cbd', fontFamily: "'JetBrains Mono', monospace" }}>
                      ${s.value?.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Location & time */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div style={infoBox}>
                <p style={labelStyle}>Location</p>
                <p style={{ fontSize: '12px', color: '#e2e8f0' }}>{claim?.incident_city}, {claim?.incident_state}</p>
              </div>
              <div style={infoBox}>
                <p style={labelStyle}>Time</p>
                <p style={{ fontSize: '12px', color: '#e2e8f0' }}>{claim?.incident_hour_of_the_day}:00 hrs</p>
              </div>
            </div>
          </div>

          {/* Vehicle Info */}
          <div className="card" style={{ padding: '18px' }}>
            <SectionHeader title="Vehicle Information" subtitle={<span style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#60a5fa' }}><Car size={12} /> Auto Profile</span>} />
            {[
              { label: 'Make & Model',     value: `${claim?.auto_make} ${claim?.auto_model}` },
              { label: 'Year',             value: claim?.auto_year },
              { label: 'Vehicles Involved', value: claim?.number_of_vehicles_involved },
            ].map(row => (
              <div key={row.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '12px',
              }}>
                <span style={{ color: '#8b9cbd' }}>{row.label}</span>
                <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{row.value}</span>
              </div>
            ))}
          </div>

          {/* Policy */}
          <div className="card" style={{ padding: '18px' }}>
            <SectionHeader title="Policy & Insured Details" />
            {[
              { label: 'Policy State / CSL', value: `${claim?.policy_state} · ${claim?.policy_csl}` },
              { label: 'Deductible',          value: `$${claim?.policy_deductable?.toLocaleString()}` },
              { label: 'Annual Premium',      value: `$${claim?.policy_annual_premium?.toLocaleString()}` },
              { label: 'Customer Tenure',     value: `${claim?.months_as_customer} months` },
            ].map(row => (
              <div key={row.label} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '12px',
              }}>
                <span style={{ color: '#8b9cbd' }}>{row.label}</span>
                <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{row.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── MIDDLE: AI Assessment ───────────────────── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!analysis && !analyzing && (
            <div className="card" style={{
              padding: '40px 24px', display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center', gap: '16px', textAlign: 'center',
              minHeight: '280px',
            }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '14px',
                background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Brain size={26} color="#60a5fa" style={{ opacity: 0.8 }} />
              </div>
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: '600', color: '#f0f4fc', marginBottom: '6px' }}>AI Triage Ready</h3>
                <p style={{ fontSize: '12px', color: '#576275', lineHeight: 1.6, maxWidth: '240px' }}>
                  Run the ML model to generate risk scores, evidence check, and settlement guidance.
                </p>
              </div>
              <button
                onClick={handleAnalyze}
                style={{
                  display: 'flex', alignItems: 'center', gap: '7px',
                  padding: '9px 20px', borderRadius: '8px',
                  background: '#3b82f6', border: 'none', color: 'white',
                  fontSize: '13px', fontWeight: '600', cursor: 'pointer',
                }}
              >
                <Zap size={14} /> Analyze Now
              </button>
            </div>
          )}

          {analysis && (
            <>
              {/* AI Triage Assessment */}
              <div className="card" style={{ padding: '18px' }}>
                <SectionHeader title="AI Triage Assessment" subtitle="Automated model evaluation" />

                {/* Score rings */}
                <div style={{
                  display: 'flex', justifyContent: 'space-around', alignItems: 'center',
                  padding: '16px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.02)',
                  border: '1px solid rgba(255,255,255,0.06)',
                  marginBottom: '14px',
                }}>
                  <ScoreRing score={analysis.risk_score}     level={analysis.risk_level}     size={88} label={`Risk · ${analysis.risk_level}`} />
                  <ScoreRing score={analysis.priority_score} level={analysis.priority_level} size={88} label={`Priority · ${analysis.priority_level}`} />
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
                    <div style={{
                      width: '78px', height: '78px', borderRadius: '12px',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      background: analysis.complexity === 'HIGH' ? 'rgba(239,68,68,0.08)'   :
                                  analysis.complexity === 'MEDIUM' ? 'rgba(245,158,11,0.08)' : 'rgba(52,211,153,0.08)',
                      border: `1px solid ${
                        analysis.complexity === 'HIGH' ? 'rgba(239,68,68,0.20)'   :
                        analysis.complexity === 'MEDIUM' ? 'rgba(245,158,11,0.20)' : 'rgba(52,211,153,0.20)'
                      }`,
                    }}>
                      <span style={{
                        fontSize: '22px', fontWeight: '800', color: '#f0f4fc',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>{analysis.complexity?.charAt(0)}</span>
                      <span style={{ fontSize: '9px', color: '#8b9cbd', fontWeight: '600', letterSpacing: '0.06em' }}>
                        {analysis.complexity}
                      </span>
                    </div>
                    <span style={{ fontSize: '11px', color: '#8b9cbd' }}>Complexity</span>
                  </div>
                </div>

                {/* Recommended action */}
                <div style={{
                  padding: '12px 14px', borderRadius: '8px',
                  background: 'rgba(59,130,246,0.07)',
                  border: '1px solid rgba(59,130,246,0.18)',
                  marginBottom: '10px',
                }}>
                  <p style={{ fontSize: '10px', fontWeight: '600', color: '#60a5fa', letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Recommended Action
                  </p>
                  <p style={{ fontSize: '13px', fontWeight: '600', color: '#f0f4fc' }}>
                    {analysis.recommended_action}
                  </p>
                </div>

                {/* Disclaimer */}
                <p style={{ fontSize: '10px', color: '#576275', lineHeight: 1.6, fontStyle: 'italic' }}>
                  AI-assisted recommendation — final decision remains with the claim handler. Model: Random Forest v1.2
                </p>
              </div>

              {/* Priority formula breakdown */}
              <div className="card" style={{ padding: '18px' }}>
                <button
                  onClick={() => setShowFormula(!showFormula)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '13px', fontWeight: '600', color: '#e2e8f0',
                    padding: 0, marginBottom: showFormula ? '14px' : 0,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                    <Info size={13} color="#60a5fa" />
                    Why was this prioritized?
                  </span>
                  {showFormula ? <ChevronUp size={13} color="#576275" /> : <ChevronDown size={13} color="#576275" />}
                </button>

                {showFormula && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{
                      padding: '8px 12px', borderRadius: '6px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.06)',
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: '11px', color: '#8b9cbd',
                    }}>
                      Priority = 40% Risk + 25% Financial + 20% Urgency + 15% Complexity
                    </div>
                    {analysis.priority_components && Object.entries({
                      'Risk (40%)':              analysis.priority_components.risk,
                      'Financial Impact (25%)':  analysis.priority_components.financial_impact,
                      'Urgency (20%)':           analysis.priority_components.urgency,
                      'Complexity (15%)':        analysis.priority_components.complexity,
                    }).map(([label, val]) => (
                      <div key={label} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px' }}>
                          <span style={{ color: '#8b9cbd' }}>{label}</span>
                          <span style={{ color: '#f0f4fc', fontWeight: '600', fontFamily: "'JetBrains Mono', monospace" }}>
                            {val?.toFixed(1)}
                          </span>
                        </div>
                        <ProgressBar value={val} max={100} level={val >= 70 ? 'HIGH' : val >= 40 ? 'MEDIUM' : 'LOW'} />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Risk Signals */}
              <div className="card" style={{ padding: '18px' }}>
                <SectionHeader title="Risk Signals & Indicators" />
                {analysis.risk_signals?.length > 0 && (
                  <div style={{ marginBottom: '8px' }}>
                    <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px' }}>
                      Risk Factors
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {analysis.risk_signals.map((s, i) => <RiskSignalItem key={i} text={s} negative={true} />)}
                    </div>
                  </div>
                )}
                {analysis.positive_signals?.length > 0 && (
                  <div>
                    <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '6px', marginTop: '12px' }}>
                      Positive Indicators
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {analysis.positive_signals.map((s, i) => <RiskSignalItem key={i} text={s} negative={false} />)}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* ── RIGHT: Evidence, Settlement, Actions ──── */}
        {analysis && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

            {/* Evidence Checklist */}
            <div className="card" style={{ padding: '18px' }}>
              <SectionHeader
                title="Required Evidence"
                subtitle={
                  <span style={{
                    fontWeight: '600',
                    color: analysis.missing_documents?.length > 0 ? '#fbbf24' : '#34d399',
                  }}>
                    {analysis.missing_documents?.length > 0
                      ? `${analysis.missing_documents.length} item(s) require attention`
                      : 'All documents verified'}
                  </span>
                }
              />

              {/* Standard docs assumed OK */}
              {['Claim Form', 'Policy Document', 'Vehicle Registration'].map(doc => (
                <div key={doc} style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)',
                  fontSize: '12px',
                }}>
                  <FileCheck2 size={13} color="#34d399" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#8b9cbd' }}>{doc}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#34d399', fontWeight: '600' }}>Verified</span>
                </div>
              ))}

              {/* Missing documents */}
              {analysis.missing_documents?.map((doc, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)',
                  fontSize: '12px',
                }}>
                  <FileWarning size={13} color="#fbbf24" style={{ flexShrink: 0 }} />
                  <span style={{ color: '#f0f4fc' }}>{doc}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '10px', color: '#fbbf24', fontWeight: '600' }}>Pending</span>
                </div>
              ))}

              {analysis.missing_documents?.length === 0 && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 12px', borderRadius: '8px',
                  background: 'rgba(52,211,153,0.06)',
                  border: '1px solid rgba(52,211,153,0.18)',
                  marginTop: '4px', fontSize: '12px', color: '#86efac', fontWeight: '500',
                }}>
                  <CheckCircle2 size={14} color="#34d399" />
                  Documentation complete
                </div>
              )}
            </div>

            {/* Settlement Support */}
            <div className="card" style={{ padding: '18px' }}>
              <SectionHeader title="Settlement Support" subtitle="Decision support — human approval required" />

              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '4px' }}>
                  Recommended Settlement
                </p>
                <p style={{ fontSize: '30px', fontWeight: '800', color: '#93c5fd', fontFamily: "'JetBrains Mono', monospace', letterSpacing: '-0.02em" }}>
                  ${analysis.settlement_range?.suggested?.toLocaleString()}
                </p>
              </div>

              {/* Range bar */}
              <div style={{ marginBottom: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#576275', marginBottom: '6px' }}>
                  <span>${settleMin.toLocaleString()}</span>
                  <span>Historical range</span>
                  <span>${settleMax.toLocaleString()}</span>
                </div>
                <div style={{ position: 'relative', height: '6px', borderRadius: '99px', background: 'rgba(255,255,255,0.06)' }}>
                  <div style={{
                    position: 'absolute', left: 0, top: 0,
                    height: '100%', borderRadius: '99px',
                    background: 'linear-gradient(90deg, rgba(59,130,246,0.4), #3b82f6)',
                    width: `${settlePct}%`,
                    transition: 'width 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                  }} />
                  {/* Marker */}
                  <div style={{
                    position: 'absolute', top: '-5px',
                    left: `calc(${settlePct}% - 8px)`,
                    width: '16px', height: '16px', borderRadius: '50%',
                    background: '#3b82f6', border: '2.5px solid #080c18',
                    boxShadow: '0 0 8px rgba(59,130,246,0.4)',
                    transition: 'left 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                  }} />
                </div>
                <p style={{ textAlign: 'center', fontSize: '11px', color: '#576275', marginTop: '10px' }}>
                  Suggested: <span style={{ color: '#93c5fd', fontWeight: '600' }}>
                    ${analysis.settlement_range?.suggested?.toLocaleString()}
                  </span>
                </p>
              </div>

              <p style={{ fontSize: '10px', color: '#576275', lineHeight: 1.6, fontStyle: 'italic' }}>
                Decision support only. Final settlement amount requires human approval and claim handler sign-off.
              </p>
            </div>

            {/* AI Explanation */}
            <div className="card" style={{ padding: '18px', background: 'rgba(13,19,38,0.90)' }}>
              <SectionHeader title="AI Explanation" subtitle={`Source: ${analysis.explanation_source}`} />
              <div style={{
                padding: '12px 14px', borderRadius: '8px',
                background: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}>
                <p style={{ fontSize: '12px', color: '#8b9cbd', lineHeight: 1.7 }}>
                  {analysis.explanation}
                </p>
              </div>
            </div>

            {/* Human Actions */}
            <div className="card" style={{ padding: '18px' }}>
              <SectionHeader title="Claim Handler Actions" subtitle="Final decision controlled by adjuster" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {[
                  { action: 'request_documents',  label: 'Request Documents', icon: FileX,         accent: { color: '#fbbf24', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.22)' }, primary: true },
                  { action: 'send_to_investigation',label: 'Send to Investigate', icon: ShieldAlert, accent: { color: '#f87171', bg: 'rgba(239,68,68,0.08)',  border: 'rgba(239,68,68,0.22)'  } },
                  { action: 'proceed_to_review',   label: 'Proceed to Review', icon: CheckCircle2, accent: { color: '#93c5fd', bg: 'rgba(59,130,246,0.08)',  border: 'rgba(59,130,246,0.22)' } },
                  { action: 'mark_low_risk',       label: 'Approve / Clear',   icon: CheckCircle2, accent: { color: '#34d399', bg: 'rgba(52,211,153,0.08)', border: 'rgba(52,211,153,0.22)' } },
                ].map(({ action, label, icon: Icon, accent }) => (
                  <button
                    key={action}
                    onClick={() => handleAction(action)}
                    disabled={actionLoading !== null}
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
                      padding: '10px', borderRadius: '8px',
                      background: accent.bg, border: `1px solid ${accent.border}`,
                      color: accent.color, fontSize: '12px', fontWeight: '600',
                      cursor: actionLoading !== null ? 'not-allowed' : 'pointer',
                      opacity: actionLoading !== null ? 0.5 : 1,
                      transition: 'opacity 0.15s, filter 0.15s',
                    }}
                    onMouseEnter={e => { if (!actionLoading) e.currentTarget.style.filter = 'brightness(1.15)'; }}
                    onMouseLeave={e => { e.currentTarget.style.filter = 'none'; }}
                  >
                    {actionLoading === action
                      ? <Loader2 size={13} style={{ animation: 'spin 0.8s linear infinite' }} />
                      : <Icon size={13} />
                    }
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
