import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  FileText, AlertTriangle, Shield, Clock, FileQuestion,
  ArrowRight, RefreshCw, Search
} from 'lucide-react';
import api from '../services/api';
import {
  KpiCard, Badge, StatusBadge, LoadingSpinner, ErrorMessage, SectionHeader
} from '../components/shared';

const RISK_COLORS = { HIGH: '#ef4444', MEDIUM: '#f59e0b', LOW: '#10b981' };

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
          <span style={{ color: '#8b9cbd' }}>{p.name}:</span>
          <span style={{ color: '#f0f4fc', fontWeight: '700', fontFamily: "'JetBrains Mono', monospace" }}>
            {p.value?.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function DashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [tableFilter, setTableFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const load = async () => {
    try {
      const [dash, claimsData] = await Promise.all([
        api.dashboard(),
        api.claims({ page: 1, page_size: 15 }),
      ]);
      setDashboard(dash);
      setClaims(claimsData.claims || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRefresh = () => { setRefreshing(true); load(); };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;
  if (error)   return <div className="page-container"><ErrorMessage message={error} /></div>;

  const riskChartData = (dashboard?.risk_distribution || []).map(d => ({
    name: d.level, value: d.count, fill: RISK_COLORS[d.level] || '#64748b',
  }));

  const priorityChartData = (dashboard?.priority_distribution || []).map(d => ({
    name: d.level, Claims: d.count,
  }));

  const amountChartData = dashboard?.claim_amount_distribution || [];

  const filteredClaims = claims.filter(c => {
    if (tableFilter === 'HIGH_RISK'      && c.risk_level !== 'HIGH')     return false;
    if (tableFilter === 'HIGH_PRIORITY'  && c.priority_level !== 'HIGH') return false;
    if (tableFilter === 'MISSING_DOCS'   && c.missing_docs_count === 0)  return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        c.claim_id.toLowerCase().includes(q) ||
        c.incident_type.toLowerCase().includes(q) ||
        (c.auto_make && c.auto_make.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
        <div style={{ position: 'relative' }}>
          <KpiCard title="Total Claims"        value={dashboard?.total_claims}    icon={FileText}      color="blue"   subtext="Full portfolio" />
        </div>
        <div style={{ position: 'relative' }}>
          <KpiCard title="High Priority"       value={dashboard?.high_priority}   icon={AlertTriangle} color="red"    subtext={`${((dashboard?.high_priority / (dashboard?.total_claims || 1)) * 100).toFixed(1)}% of queue`} />
        </div>
        <div style={{ position: 'relative' }}>
          <KpiCard title="High Risk Flagged"   value={dashboard?.high_risk}       icon={Shield}        color="amber"  subtext={`${dashboard?.fraud_rate_pct}% fraud rate`} />
        </div>
        <div style={{ position: 'relative' }}>
          <KpiCard title="Pending Review"      value={dashboard?.pending_review}  icon={Clock}         color="purple" subtext="Awaiting approval" />
        </div>
        <div style={{ position: 'relative' }}>
          <KpiCard title="Missing Evidence"    value={dashboard?.missing_evidence} icon={FileQuestion} color="green"  subtext="Docs incomplete" />
        </div>
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
        {/* Risk Distribution Pie */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Risk Distribution" subtitle="ML-predicted risk tiers" />
          <div style={{ height: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={riskChartData} dataKey="value" nameKey="name"
                  cx="50%" cy="50%" outerRadius={78} innerRadius={46} paddingAngle={4}>
                  {riskChartData.map((d, i) => (
                    <Cell key={i} fill={d.fill} stroke="rgba(8,12,24,0.8)" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
                <Legend iconType="circle" iconSize={7}
                  formatter={v => <span style={{ fontSize: '11px', fontWeight: '500', color: '#8b9cbd', marginLeft: '3px' }}>{v}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Bar */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Priority Queue" subtitle="Claims by urgency level" />
          <div style={{ height: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={priorityChartData} barSize={32}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#8b9cbd' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#576275' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="Claims" radius={[5, 5, 0, 0]}>
                  {priorityChartData.map((d, i) => (
                    <Cell key={i} fill={RISK_COLORS[d.name] || '#3b82f6'} fillOpacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Amount Distribution */}
        <div className="card" style={{ padding: '20px' }}>
          <SectionHeader title="Claim Amount Ranges" subtitle="Volume by financial value" />
          <div style={{ height: '200px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={amountChartData} barSize={22}>
                <XAxis dataKey="range" tick={{ fontSize: 9, fill: '#8b9cbd' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#576275' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="count" fill="#6366f1" fillOpacity={0.8} radius={[5, 5, 0, 0]} name="Claims" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Claims Queue Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        {/* Table controls */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          background: 'rgba(8,12,24,0.50)',
        }}>
          <div>
            <h2 style={{ fontSize: '13px', fontWeight: '600', color: '#e2e8f0' }}>Active Triage Queue</h2>
            <p style={{ fontSize: '11px', color: '#576275', marginTop: '2px' }}>Top priority claims queued for review</p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            {/* Search */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Search size={12} style={{ position: 'absolute', left: '9px', color: '#576275', pointerEvents: 'none' }} />
              <input
                id="claims-search-input"
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search..."
                style={{
                  width: '160px',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '7px',
                  padding: '6px 10px 6px 28px',
                  fontSize: '12px',
                  color: '#f0f4fc',
                  outline: 'none',
                }}
              />
            </div>

            {/* Filter tabs */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '8px',
              padding: '3px',
              gap: '2px',
            }}>
              {[
                { id: 'ALL',           label: 'All' },
                { id: 'HIGH_RISK',     label: 'High Risk' },
                { id: 'HIGH_PRIORITY', label: 'High Priority' },
                { id: 'MISSING_DOCS',  label: 'Missing Docs' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setTableFilter(tab.id)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '5px',
                    fontSize: '11px',
                    fontWeight: '500',
                    border: 'none',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    background: tableFilter === tab.id ? '#3b82f6' : 'transparent',
                    color:      tableFilter === tab.id ? '#ffffff'  : '#8b9cbd',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleRefresh}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                padding: '6px 12px',
                borderRadius: '7px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '11px',
                fontWeight: '500',
                color: '#8b9cbd',
                cursor: 'pointer',
              }}
            >
              <RefreshCw size={12} style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none', color: refreshing ? '#60a5fa' : 'inherit' }} />
              Refresh
            </button>
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: 'auto' }}>
          <table className="claims-table" style={{ textAlign: 'left' }}>
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Incident</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'center' }}>Risk</th>
                <th style={{ textAlign: 'center' }}>Priority</th>
                <th style={{ textAlign: 'center' }}>Complexity</th>
                <th>Status</th>
                <th>Action</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: '40px', textAlign: 'center', color: '#576275', fontSize: '13px' }}>
                    No matching claims found
                  </td>
                </tr>
              ) : (
                filteredClaims.map(c => (
                  <tr key={c.claim_id} onClick={() => navigate(`/claims/${c.claim_id}`)}>
                    <td>
                      <span style={{
                        fontSize: '12px',
                        fontWeight: '700',
                        color: '#60a5fa',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {c.claim_id}
                      </span>
                    </td>
                    <td style={{ color: '#e2e8f0', fontSize: '12px', fontWeight: '500' }}>{c.incident_type}</td>
                    <td style={{ textAlign: 'right', fontWeight: '700', color: '#f0f4fc', fontFamily: "'JetBrains Mono', monospace", fontSize: '12px' }}>
                      ${c.total_claim_amount?.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <span style={{
                          fontSize: '12px',
                          fontWeight: '700',
                          color: c.risk_level === 'HIGH' ? '#f87171' : c.risk_level === 'MEDIUM' ? '#fbbf24' : '#34d399',
                          fontFamily: "'JetBrains Mono', monospace",
                        }}>{c.risk_score}%</span>
                        <Badge level={c.risk_level} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '12px', fontWeight: '700', color: '#f0f4fc', fontFamily: "'JetBrains Mono', monospace" }}>
                          {c.priority_score}
                        </span>
                        <Badge level={c.priority_level} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}><Badge level={c.complexity} /></td>
                    <td><StatusBadge status={c.status} /></td>
                    <td style={{ fontSize: '11px', color: '#8b9cbd', maxWidth: '160px' }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.recommended_action}
                      </span>
                    </td>
                    <td>
                      <button
                        onClick={e => { e.stopPropagation(); navigate(`/claims/${c.claim_id}`); }}
                        title="View claim"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.07)',
                          cursor: 'pointer',
                          color: '#8b9cbd',
                          transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#3b82f6'; e.currentTarget.style.color = 'white'; }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#8b9cbd'; }}
                      >
                        <ArrowRight size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer stats */}
        <div style={{
          padding: '12px 20px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '24px',
          background: 'rgba(8,12,24,0.40)',
        }}>
          {[
            { label: 'Avg Claim Value',    value: `$${dashboard?.avg_claim_amount?.toLocaleString()}` },
            { label: 'Fraud Rate',         value: `${dashboard?.fraud_rate_pct}%` },
            { label: 'Total Portfolio',    value: `$${(dashboard?.total_claim_value / 1e6)?.toFixed(2)}M` },
          ].map(s => (
            <div key={s.label}>
              <p style={{ fontSize: '10px', fontWeight: '600', color: '#576275', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '2px' }}>
                {s.label}
              </p>
              <p style={{ fontSize: '16px', fontWeight: '700', color: '#f0f4fc', fontFamily: "'JetBrains Mono', monospace" }}>
                {s.value}
              </p>
            </div>
          ))}
          <div style={{ marginLeft: 'auto' }}>
            <button
              onClick={() => navigate('/claims')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '7px 14px',
                borderRadius: '7px',
                background: 'rgba(59,130,246,0.12)',
                border: '1px solid rgba(59,130,246,0.25)',
                color: '#93c5fd',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer',
              }}
            >
              View Full Queue <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
