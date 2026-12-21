import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../services/api';
import { LoadingSpinner, ErrorMessage, SectionHeader } from '../components/shared';
import { BarChart2, ShieldAlert, DollarSign, TrendingUp } from 'lucide-react';

const RISK_COLORS   = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#10b981' };
const CHART_COLORS  = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#f97316'];

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(13,19,38,0.97)',
      border: '1px solid rgba(255,255,255,0.10)',
      borderRadius: '8px',
      padding: '8px 12px',
      fontSize: '12px',
      boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
    }}>
      {label && <p style={{ color: '#8b9cbd', marginBottom: '4px', fontWeight: '500' }}>{label}</p>}
      {payload.map((p, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: p.color || p.fill, flexShrink: 0 }} />
          <span style={{ color: '#8b9cbd' }}>{p.name || p.dataKey}:</span>
          <span style={{ color: '#f0f4fc', fontWeight: '700', fontFamily: "'JetBrains Mono', monospace" }}>
            {p.value?.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
};

function StatCard({ label, value, color, icon: Icon }) {
  return (
    <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
      <div style={{
        flexShrink: 0, width: '38px', height: '38px', borderRadius: '10px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.07)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={17} color={color} />
      </div>
      <div>
        <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: '3px' }}>
          {label}
        </p>
        <p style={{ fontSize: '20px', fontWeight: '800', color, fontFamily: "'JetBrains Mono', monospace", letterSpacing: '-0.01em' }}>
          {value}
        </p>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const d = await api.dashboard();
        setData(d);
      } catch (e) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LoadingSpinner text="Loading portfolio analytics..." />;
  if (error)   return <div className="page-container"><ErrorMessage message={error} /></div>;

  const riskData     = (data?.risk_distribution || []).map(d => ({ name: d.level, value: d.count, fill: RISK_COLORS[d.level] }));
  const incidentData = data?.incident_type_distribution || [];
  const severityData = data?.severity_distribution || [];
  const amountData   = data?.claim_amount_distribution || [];

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
        <StatCard label="Total Claims"          value={data?.total_claims?.toLocaleString()}                  color="#93c5fd" icon={BarChart2}   />
        <StatCard label="Average Claim Value"   value={`$${data?.avg_claim_amount?.toLocaleString()}`}         color="#c084fc" icon={DollarSign}  />
        <StatCard label="Dataset Fraud Rate"    value={`${data?.fraud_rate_pct}%`}                             color="#f87171" icon={ShieldAlert} />
        <StatCard label="Total Exposure"        value={`$${(data?.total_claim_value / 1e6)?.toFixed(1)}M`}    color="#34d399" icon={TrendingUp}  />
      </div>

      {/* Charts 2x2 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>

        {/* Risk Distribution */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Risk Distribution" subtitle="ML-predicted risk tiers across all claims" />
          <div style={{ height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskData} dataKey="value" nameKey="name" cx="50%" cy="50%"
                  outerRadius={90} innerRadius={52} paddingAngle={4}>
                  {riskData.map((d, i) => <Cell key={i} fill={d.fill} stroke="rgba(8,12,24,0.8)" strokeWidth={2} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={7}
                  formatter={v => <span style={{ fontSize: '11px', fontWeight: '500', color: '#8b9cbd', marginLeft: '3px' }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Claims by Incident Type */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Claims by Incident Type" subtitle="Distribution of claim categories" />
          <div style={{ height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incidentData} layout="vertical" barSize={14}>
                <XAxis type="number" tick={{ fontSize: 10, fill: '#576275' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="incident_type" tick={{ fontSize: 10, fill: '#8b9cbd' }}
                  axisLine={false} tickLine={false} width={120} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#3b82f6" fillOpacity={0.8} radius={[0, 5, 5, 0]} name="Claims" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Claim Amount Distribution */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Financial Amount Distribution" subtitle="Claims volume by dollar range" />
          <div style={{ height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={amountData} barSize={30}>
                <XAxis dataKey="range" tick={{ fontSize: 9, fill: '#576275' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#576275' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#8b5cf6" fillOpacity={0.8} radius={[5, 5, 0, 0]} name="Claims" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Distribution */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Incident Severity Tiers" subtitle="Breakdown by severity classification" />
          <div style={{ height: '240px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={severityData} dataKey="count" nameKey="severity"
                  cx="50%" cy="50%" outerRadius={90} paddingAngle={3}>
                  {severityData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} stroke="rgba(8,12,24,0.8)" strokeWidth={2} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={7}
                  formatter={v => <span style={{ fontSize: '11px', fontWeight: '500', color: '#8b9cbd', marginLeft: '3px' }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
