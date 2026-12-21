import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Cpu, Activity, Target, ShieldCheck, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';
import { LoadingSpinner, ErrorMessage, SectionHeader } from '../components/shared';

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(13,19,38,0.97)',
      border: '1px solid rgba(255,255,255,0.10)',
      borderRadius: '8px',
      padding: '8px 12px',
      fontSize: '12px',
    }}>
      {label && <p style={{ color: '#8b9cbd', marginBottom: '4px' }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color, fontFamily: "'JetBrains Mono', monospace", fontWeight: '600' }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(4) : p.value}
        </p>
      ))}
    </div>
  );
};

function MetricPill({ label, value, color, description }) {
  const pct = parseFloat(value) * 100;
  const display = (pct <= 100 && pct >= 0) ? `${pct.toFixed(1)}%` : value;
  return (
    <div className="card" style={{ padding: '16px' }}>
      <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '6px' }}>{label}</p>
      <p style={{ fontSize: '26px', fontWeight: '800', color, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '-0.02em', lineHeight: 1 }}>
        {display}
      </p>
      {description && <p style={{ fontSize: '11px', color: '#576275', marginTop: '4px' }}>{description}</p>}
    </div>
  );
}

export default function ModelPage() {
  const [metrics, setMetrics]   = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const m = await api.modelMetrics();
        setMetrics(m);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner text="Loading ML model metrics..." />;
  if (error)   return <div className="page-container"><ErrorMessage message={error} /></div>;

  const featureData = (metrics?.top_features || []).map(f => ({
    feature: f.feature.replace(/_/g, ' '),
    importance: parseFloat(f.importance.toFixed(4)),
  }));

  const cm = metrics?.confusion_matrix || [[0,0],[0,0]];
  const tn = cm[0][0], fp = cm[0][1], fn = cm[1][0], tp = cm[1][1];

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* Header */}
      <div className="card" style={{ padding: '16px 20px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <Cpu size={16} color="#60a5fa" />
            <h1 style={{ fontSize: '15px', fontWeight: '700', color: '#f0f4fc', letterSpacing: '-0.01em' }}>
              RandomForest Fraud Model
            </h1>
          </div>
          <p style={{ fontSize: '11px', color: '#576275' }}>
            Trained on {((metrics?.train_samples || 0) + (metrics?.test_samples || 0)).toLocaleString()} historical insurance claims ·
            Target: <span style={{ color: '#93c5fd', fontFamily: "'JetBrains Mono', monospace" }}>fraud_reported</span>
          </p>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '6px 12px', borderRadius: '7px',
          background: 'rgba(52,211,153,0.08)',
          border: '1px solid rgba(52,211,153,0.20)',
          fontSize: '11px', fontWeight: '500', color: '#34d399',
        }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34d399' }} />
          Production Model Online
        </div>
      </div>

      {/* Dataset Split + Core Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'rgba(59,130,246,0.10)', border: '1px solid rgba(59,130,246,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Activity size={16} color="#60a5fa" />
          </div>
          <div>
            <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '3px' }}>Training Set</p>
            <p style={{ fontSize: '18px', fontWeight: '800', color: '#93c5fd', fontFamily: "'JetBrains Mono', monospace" }}>{metrics?.train_samples?.toLocaleString()}</p>
          </div>
        </div>
        <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '9px', background: 'rgba(167,139,250,0.10)', border: '1px solid rgba(167,139,250,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Target size={16} color="#c084fc" />
          </div>
          <div>
            <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '3px' }}>Test Set</p>
            <p style={{ fontSize: '18px', fontWeight: '800', color: '#c084fc', fontFamily: "'JetBrains Mono', monospace" }}>{metrics?.test_samples?.toLocaleString()}</p>
          </div>
        </div>
        <MetricPill label="Accuracy"  value={metrics?.accuracy}  color="#93c5fd" description="Overall prediction" />
        <MetricPill label="Precision" value={metrics?.precision} color="#c084fc" description="True fraud / predicted fraud" />
        <MetricPill label="Recall"    value={metrics?.recall}    color="#fbbf24" description="Detected / actual fraud" />
        <MetricPill label="F1 Score"  value={metrics?.f1_score}  color="#34d399" description="Harmonic mean" />
      </div>

      {/* Confusion Matrix + Model Config */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px' }}>

        {/* Confusion Matrix */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Confusion Matrix" subtitle="Test evaluation results" />

          {/* Matrix labels */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0', marginBottom: '4px' }}>
            <div />
            <div style={{ textAlign: 'center', fontSize: '10px', color: '#576275', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Predicted: No Fraud</div>
            <div style={{ textAlign: 'center', fontSize: '10px', color: '#576275', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Predicted: Fraud</div>
          </div>

          {/* Matrix cells */}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr 1fr', gap: '6px', alignItems: 'center' }}>
            {/* Row label 1 */}
            <div style={{ fontSize: '10px', color: '#576275', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', writingMode: 'vertical-rl', transform: 'rotate(180deg)', paddingRight: '4px' }}>Actual: No Fraud</div>

            {/* TN */}
            <div style={{ padding: '16px', borderRadius: '10px', textAlign: 'center', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.20)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '4px' }}>
                <CheckCircle2 size={12} color="#34d399" />
                <span style={{ fontSize: '10px', color: '#34d399', fontWeight: '600' }}>True Neg</span>
              </div>
              <p style={{ fontSize: '26px', fontWeight: '800', color: '#34d399', fontFamily: "'JetBrains Mono', monospace" }}>{tn}</p>
              <p style={{ fontSize: '10px', color: '#576275', marginTop: '4px' }}>Correctly cleared</p>
            </div>

            {/* FP */}
            <div style={{ padding: '16px', borderRadius: '10px', textAlign: 'center', background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.18)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '4px' }}>
                <AlertCircle size={12} color="#f87171" />
                <span style={{ fontSize: '10px', color: '#f87171', fontWeight: '600' }}>False Pos</span>
              </div>
              <p style={{ fontSize: '26px', fontWeight: '800', color: '#f87171', fontFamily: "'JetBrains Mono', monospace" }}>{fp}</p>
              <p style={{ fontSize: '10px', color: '#576275', marginTop: '4px' }}>False alarm</p>
            </div>

            {/* Row label 2 */}
            <div style={{ fontSize: '10px', color: '#576275', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.05em', writingMode: 'vertical-rl', transform: 'rotate(180deg)', paddingRight: '4px' }}>Actual: Fraud</div>

            {/* FN */}
            <div style={{ padding: '16px', borderRadius: '10px', textAlign: 'center', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.18)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '4px' }}>
                <AlertCircle size={12} color="#fbbf24" />
                <span style={{ fontSize: '10px', color: '#fbbf24', fontWeight: '600' }}>False Neg</span>
              </div>
              <p style={{ fontSize: '26px', fontWeight: '800', color: '#fbbf24', fontFamily: "'JetBrains Mono', monospace" }}>{fn}</p>
              <p style={{ fontSize: '10px', color: '#576275', marginTop: '4px' }}>Missed fraud</p>
            </div>

            {/* TP */}
            <div style={{ padding: '16px', borderRadius: '10px', textAlign: 'center', background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.20)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px', marginBottom: '4px' }}>
                <CheckCircle2 size={12} color="#34d399" />
                <span style={{ fontSize: '10px', color: '#34d399', fontWeight: '600' }}>True Pos</span>
              </div>
              <p style={{ fontSize: '26px', fontWeight: '800', color: '#34d399', fontFamily: "'JetBrains Mono', monospace" }}>{tp}</p>
              <p style={{ fontSize: '10px', color: '#576275', marginTop: '4px' }}>Fraud caught</p>
            </div>
          </div>
        </div>

        {/* Model Config */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Model Configuration" subtitle="RandomForest hyperparameters" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
            {[
              ['Algorithm',            'RandomForestClassifier'],
              ['Estimators',           '100 Trees'],
              ['Max Tree Depth',       '10'],
              ['Class Weighting',      'Balanced'],
              ['Train / Test Split',   '80% / 20%'],
              ['Random Seed',          '42'],
              ['Target Variable',      'fraud_reported (Binary)'],
              ['Features Evaluated',   `${metrics?.feature_names?.length || 0} features`],
            ].map(([k, v]) => (
              <div key={k} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '9px 0',
                borderBottom: '1px solid rgba(255,255,255,0.04)',
                fontSize: '12px',
              }}>
                <span style={{ color: '#8b9cbd' }}>{k}</span>
                <span style={{ color: '#f0f4fc', fontWeight: '600', fontFamily: "'JetBrains Mono', monospace", fontSize: '11px' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Feature Importance */}
      <div className="card" style={{ padding: '20px' }}>
        <SectionHeader
          title="Feature Importance"
          subtitle="Most influential variables driving risk score inference"
        />
        <div style={{ height: '320px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={featureData} layout="vertical" barSize={13}>
              <XAxis type="number" tick={{ fontSize: 10, fill: '#576275' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="feature" tick={{ fontSize: 10, fill: '#8b9cbd' }}
                axisLine={false} tickLine={false} width={160} />
              <Tooltip content={<ChartTooltip />} />
              <Bar dataKey="importance" radius={[0, 5, 5, 0]} name="Importance">
                {featureData.map((_, i) => (
                  <Cell key={i} fill={`hsl(${215 - i * 10}, 70%, ${60 - i * 2}%)`} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
