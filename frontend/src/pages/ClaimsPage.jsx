import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, RefreshCw, ArrowRight, X, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import { Badge, StatusBadge, LoadingSpinner, ErrorMessage } from '../components/shared';

export default function ClaimsPage() {
  const navigate = useNavigate();
  const [claims, setClaims]               = useState([]);
  const [total, setTotal]                 = useState(0);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState(null);
  const [search, setSearch]               = useState('');
  const [riskFilter, setRiskFilter]       = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [page, setPage]                   = useState(1);
  const PAGE_SIZE = 25;

  const load = async () => {
    setLoading(true);
    try {
      const params = { page, page_size: PAGE_SIZE };
      if (riskFilter !== 'ALL')     params.risk_filter     = riskFilter;
      if (priorityFilter !== 'ALL') params.priority_filter = priorityFilter;
      const data = await api.claims(params);
      setClaims(data.claims || []);
      setTotal(data.total || 0);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, riskFilter, priorityFilter]);

  const filtered = search
    ? claims.filter(c =>
        c.claim_id.toLowerCase().includes(search.toLowerCase()) ||
        c.incident_type.toLowerCase().includes(search.toLowerCase()) ||
        (c.auto_make && c.auto_make.toLowerCase().includes(search.toLowerCase())) ||
        (c.incident_city && c.incident_city.toLowerCase().includes(search.toLowerCase()))
      )
    : claims;

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const inputStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '7px',
    padding: '7px 12px',
    fontSize: '12px',
    color: '#f0f4fc',
    outline: 'none',
    transition: 'border-color 0.15s',
  };

  return (
    <div className="page-container" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

      {/* Filter Bar */}
      <div className="card" style={{ padding: '14px 16px' }}>
        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '10px',
        }}>
          {/* Search */}
          <div style={{ position: 'relative', flex: '1', minWidth: '180px', maxWidth: '320px' }}>
            <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: '#576275', pointerEvents: 'none' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search claim ID, incident, vehicle..."
              style={{ ...inputStyle, width: '100%', paddingLeft: '30px', paddingRight: search ? '28px' : '12px' }}
              onFocus={e => e.target.style.borderColor = 'rgba(59,130,246,0.40)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.08)'}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer', color: '#576275',
                  display: 'flex', alignItems: 'center',
                }}
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#576275' }}>
            <Filter size={13} />
            <span style={{ fontSize: '11px', fontWeight: '500', color: '#8b9cbd' }}>Filters:</span>
          </div>

          {/* Risk filter */}
          <select
            value={riskFilter}
            onChange={e => { setRiskFilter(e.target.value); setPage(1); }}
            style={{ ...inputStyle, cursor: 'pointer' }}
          >
            <option value="ALL">All Risk Levels</option>
            <option value="HIGH">High Risk</option>
            <option value="MEDIUM">Medium Risk</option>
            <option value="LOW">Low Risk</option>
          </select>

          {/* Priority filter */}
          <select
            value={priorityFilter}
            onChange={e => { setPriorityFilter(e.target.value); setPage(1); }}
            style={{ ...inputStyle, cursor: 'pointer' }}
          >
            <option value="ALL">All Priority</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>

          {/* Clear filters */}
          {(riskFilter !== 'ALL' || priorityFilter !== 'ALL' || search) && (
            <button
              onClick={() => { setRiskFilter('ALL'); setPriorityFilter('ALL'); setSearch(''); setPage(1); }}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: '#8b9cbd', fontSize: '11px', fontWeight: '500',
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '4px 8px', borderRadius: '5px',
                transition: 'color 0.15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#f0f4fc'}
              onMouseLeave={e => e.currentTarget.style.color = '#8b9cbd'}
            >
              <X size={11} /> Clear
            </button>
          )}

          {/* Refresh */}
          <button
            onClick={load}
            style={{
              marginLeft: 'auto',
              display: 'flex', alignItems: 'center', gap: '5px',
              padding: '7px 12px', borderRadius: '7px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              fontSize: '11px', fontWeight: '500', color: '#8b9cbd', cursor: 'pointer',
            }}
          >
            <RefreshCw size={12} style={{ animation: loading ? 'spin 0.8s linear infinite' : 'none', color: loading ? '#60a5fa' : 'inherit' }} />
            Refresh
          </button>
        </div>
      </div>

      {/* Results count */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ fontSize: '12px', color: '#576275' }}>
          <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{total.toLocaleString()}</span> claims · sorted by priority score
        </p>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Table */}
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="claims-table" style={{ textAlign: 'left' }}>
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Incident Type</th>
                <th>Severity</th>
                <th>Vehicle</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th style={{ textAlign: 'center' }}>Risk</th>
                <th style={{ textAlign: 'center' }}>Priority</th>
                <th style={{ textAlign: 'center' }}>Complexity</th>
                <th style={{ textAlign: 'center' }}>Evidence</th>
                <th>Status</th>
                <th>Recommended Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={11} style={{ padding: '40px', textAlign: 'center' }}>
                    <LoadingSpinner text="Fetching claims queue..." />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ padding: '40px', textAlign: 'center', color: '#576275', fontSize: '13px' }}>
                    No matching claims found.
                  </td>
                </tr>
              ) : (
                filtered.map(c => (
                  <tr key={c.claim_id} onClick={() => navigate(`/claims/${c.claim_id}`)}>
                    <td>
                      <span style={{
                        fontSize: '12px', fontWeight: '700', color: '#60a5fa',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {c.claim_id}
                      </span>
                    </td>
                    <td style={{ color: '#e2e8f0', fontSize: '12px', fontWeight: '500' }}>{c.incident_type}</td>
                    <td style={{ fontSize: '12px', color: '#8b9cbd' }}>{c.incident_severity}</td>
                    <td style={{ fontSize: '12px', color: '#8b9cbd' }}>
                      {c.auto_make}{c.auto_model ? ` · ${c.auto_model}` : ''}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontWeight: '700', color: '#f0f4fc', fontSize: '12px' }}>
                      ${c.total_claim_amount?.toLocaleString()}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                        <span style={{
                          fontSize: '11px', fontWeight: '700', fontFamily: "'JetBrains Mono', monospace",
                          color: c.risk_level === 'HIGH' ? '#f87171' : c.risk_level === 'MEDIUM' ? '#fbbf24' : '#34d399',
                        }}>
                          {c.risk_score}%
                        </span>
                        <Badge level={c.risk_level} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                        <span style={{ fontSize: '11px', fontWeight: '700', color: '#f0f4fc', fontFamily: "'JetBrains Mono', monospace" }}>
                          {c.priority_score}
                        </span>
                        <Badge level={c.priority_level} />
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}><Badge level={c.complexity} /></td>
                    <td style={{ textAlign: 'center' }}>
                      {c.missing_docs_count > 0 ? (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          padding: '2px 8px', borderRadius: '99px', fontSize: '11px', fontWeight: '600',
                          color: '#fbbf24', background: 'rgba(245,158,11,0.10)', border: '1px solid rgba(245,158,11,0.22)',
                        }}>
                          {c.missing_docs_count} missing
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex', alignItems: 'center', gap: '4px',
                          padding: '2px 8px', borderRadius: '99px', fontSize: '11px', fontWeight: '600',
                          color: '#34d399', background: 'rgba(52,211,153,0.10)', border: '1px solid rgba(52,211,153,0.22)',
                        }}>
                          Complete
                        </span>
                      )}
                    </td>
                    <td><StatusBadge status={c.status} /></td>
                    <td style={{ fontSize: '11px', color: '#8b9cbd', maxWidth: '160px' }}>
                      <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {c.recommended_action}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid rgba(255,255,255,0.05)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          background: 'rgba(8,12,24,0.40)',
        }}>
          <p style={{ fontSize: '12px', color: '#576275' }}>
            Showing{' '}
            <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{Math.min((page - 1) * PAGE_SIZE + 1, total)}</span>
            {' – '}
            <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{Math.min(page * PAGE_SIZE, total)}</span>
            {' of '}
            <span style={{ color: '#f0f4fc', fontWeight: '600' }}>{total.toLocaleString()}</span>
            {' claims'}
          </p>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '5px 12px', borderRadius: '7px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px', fontWeight: '500', color: '#8b9cbd',
                cursor: page === 1 ? 'not-allowed' : 'pointer',
                opacity: page === 1 ? 0.4 : 1,
              }}
            >
              <ChevronLeft size={13} /> Prev
            </button>

            <span style={{
              padding: '5px 12px',
              borderRadius: '7px',
              background: 'rgba(59,130,246,0.10)',
              border: '1px solid rgba(59,130,246,0.20)',
              fontSize: '12px',
              fontWeight: '600',
              color: '#93c5fd',
              fontFamily: "'JetBrains Mono', monospace",
            }}>
              {page} / {totalPages || 1}
            </span>

            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                padding: '5px 12px', borderRadius: '7px',
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                fontSize: '12px', fontWeight: '500', color: '#8b9cbd',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                opacity: page >= totalPages ? 0.4 : 1,
              }}
            >
              Next <ChevronRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
