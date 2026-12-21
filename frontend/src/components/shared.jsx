import React from 'react';
import { TrendingUp, AlertTriangle, Shield, CheckCircle2, Clock, FileX, Info, Loader2 } from 'lucide-react';

/* ============================================================
   BADGE — Risk/Priority/Complexity level indicator
   ============================================================ */
export function Badge({ level, size = 'sm' }) {
  const styles = {
    HIGH:   { color: '#f87171', bg: 'rgba(239,68,68,0.10)',    border: 'rgba(239,68,68,0.25)',    dot: '#f87171' },
    MEDIUM: { color: '#fbbf24', bg: 'rgba(245,158,11,0.10)',   border: 'rgba(245,158,11,0.25)',   dot: '#fbbf24' },
    LOW:    { color: '#34d399', bg: 'rgba(16,185,129,0.10)',   border: 'rgba(16,185,129,0.25)',   dot: '#34d399' },
  };
  const s = styles[level] || styles.MEDIUM;
  const pad = size === 'lg' ? '4px 10px' : '2px 8px';
  const fs  = size === 'lg' ? '12px'     : '10px';

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: pad,
      borderRadius: '99px',
      fontSize: fs,
      fontWeight: '600',
      color: s.color,
      background: s.bg,
      border: `1px solid ${s.border}`,
      whiteSpace: 'nowrap',
      lineHeight: 1,
    }}>
      <span style={{
        width: '5px',
        height: '5px',
        borderRadius: '50%',
        background: s.dot,
        flexShrink: 0,
        ...(level === 'HIGH' ? {
          boxShadow: `0 0 4px ${s.dot}`,
          animation: 'pulse 2s infinite',
        } : {}),
      }} />
      {level}
    </span>
  );
}

/* ============================================================
   STATUS BADGE — Claim workflow status
   ============================================================ */
export function StatusBadge({ status }) {
  const map = {
    'Pending Review':       { color: '#93c5fd', bg: 'rgba(59,130,246,0.10)',   border: 'rgba(59,130,246,0.20)',   icon: Clock },
    'Under Investigation':  { color: '#fb923c', bg: 'rgba(249,115,22,0.10)',  border: 'rgba(249,115,22,0.20)',  icon: AlertTriangle },
    'Documents Requested':  { color: '#c084fc', bg: 'rgba(192,132,252,0.10)', border: 'rgba(192,132,252,0.20)', icon: FileX },
    'Under Review':         { color: '#67e8f9', bg: 'rgba(103,232,249,0.10)', border: 'rgba(103,232,249,0.20)', icon: Info },
    'Low Risk - Cleared':   { color: '#34d399', bg: 'rgba(52,211,153,0.10)',  border: 'rgba(52,211,153,0.20)',  icon: CheckCircle2 },
    'Approved':             { color: '#34d399', bg: 'rgba(52,211,153,0.10)',  border: 'rgba(52,211,153,0.20)',  icon: CheckCircle2 },
    'Rejected':             { color: '#f87171', bg: 'rgba(248,113,113,0.10)', border: 'rgba(248,113,113,0.20)', icon: AlertTriangle },
  };
  const item = map[status] || { color: '#8b9cbd', bg: 'rgba(139,156,189,0.10)', border: 'rgba(139,156,189,0.20)', icon: Info };
  const Icon = item.icon;

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: '3px 9px',
      borderRadius: '99px',
      fontSize: '11px',
      fontWeight: '500',
      color: item.color,
      background: item.bg,
      border: `1px solid ${item.border}`,
      whiteSpace: 'nowrap',
    }}>
      <Icon size={11} />
      {status}
    </span>
  );
}

/* ============================================================
   SCORE RING — SVG circular progress gauge
   ============================================================ */
export function ScoreRing({ score, max = 100, level, size = 88, label }) {
  const radius      = (size - 12) / 2;
  const circ        = 2 * Math.PI * radius;
  const pct         = Math.min((score || 0) / max, 1);
  const dashOffset  = circ * (1 - pct);
  const colors      = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#34d399' };
  const color       = colors[level] || '#3b82f6';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
      <div style={{ width: size, height: size, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size/2} cy={size/2} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={6} />
          <circle
            cx={size/2} cy={size/2} r={radius} fill="none"
            stroke={color} strokeWidth={6}
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <span style={{
            color: '#f0f4fc',
            fontWeight: '800',
            letterSpacing: '-0.02em',
            fontSize: `${size * 0.22}px`,
            fontFamily: "'JetBrains Mono', monospace",
          }}>
            {typeof score === 'number' ? score.toFixed(0) : score}
          </span>
        </div>
      </div>
      {label && (
        <span style={{ fontSize: '11px', fontWeight: '500', color: '#8b9cbd', textAlign: 'center', lineHeight: 1.3 }}>
          {label}
        </span>
      )}
    </div>
  );
}

/* ============================================================
   KPI CARD — Dashboard metric card
   ============================================================ */
export function KpiCard({ title, value, icon: Icon, color = 'blue', subtext }) {
  const accent = {
    blue:   { icon: '#60a5fa', iconBg: 'rgba(59,130,246,0.10)', border: 'rgba(59,130,246,0.18)', value: '#93c5fd' },
    red:    { icon: '#f87171', iconBg: 'rgba(239,68,68,0.10)',  border: 'rgba(239,68,68,0.18)',  value: '#fca5a5' },
    amber:  { icon: '#fbbf24', iconBg: 'rgba(245,158,11,0.10)', border: 'rgba(245,158,11,0.18)', value: '#fcd34d' },
    green:  { icon: '#34d399', iconBg: 'rgba(16,185,129,0.10)', border: 'rgba(16,185,129,0.18)', value: '#6ee7b7' },
    purple: { icon: '#c084fc', iconBg: 'rgba(167,139,250,0.10)',border: 'rgba(167,139,250,0.18)',value: '#d8b4fe' },
  };
  const a = accent[color] || accent.blue;

  return (
    <div className="card" style={{ padding: '16px', display: 'flex', alignItems: 'flex-start', gap: '12px', overflow: 'hidden' }}>
      {/* Left border accent */}
      <div style={{
        position: 'absolute',
        left: 0,
        top: '20%',
        bottom: '20%',
        width: '3px',
        borderRadius: '0 3px 3px 0',
        background: a.icon,
        opacity: 0.6,
      }} />

      {/* Icon */}
      {Icon && (
        <div style={{
          flexShrink: 0,
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          background: a.iconBg,
          border: `1px solid ${a.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Icon size={18} color={a.icon} />
        </div>
      )}

      {/* Text */}
      <div style={{ minWidth: 0, flex: 1 }}>
        <p style={{
          fontSize: '10px',
          fontWeight: '600',
          color: '#576275',
          letterSpacing: '0.07em',
          textTransform: 'uppercase',
          marginBottom: '4px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {title}
        </p>
        <p style={{
          fontSize: '26px',
          fontWeight: '800',
          color: a.value,
          letterSpacing: '-0.02em',
          lineHeight: 1,
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          {typeof value === 'number' ? value.toLocaleString() : (value || '—')}
        </p>
        {subtext && (
          <p style={{ fontSize: '11px', color: '#576275', marginTop: '4px' }}>{subtext}</p>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   LOADING SPINNER
   ============================================================ */
export function LoadingSpinner({ text = 'Loading...' }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '12px',
      padding: '80px 24px',
    }} className="animate-fade-in">
      <div style={{ position: 'relative', width: '40px', height: '40px' }}>
        <div style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          border: '2px solid rgba(255,255,255,0.06)',
          borderTopColor: '#3b82f6',
          animation: 'spin 0.8s linear infinite',
        }} />
        <div style={{
          position: 'absolute',
          inset: '8px',
          borderRadius: '50%',
          border: '2px solid rgba(255,255,255,0.04)',
          borderTopColor: '#6366f1',
          animation: 'spin 1.2s linear infinite reverse',
        }} />
      </div>
      <p style={{ fontSize: '12px', color: '#576275', fontWeight: '500' }}>{text}</p>
    </div>
  );
}

/* ============================================================
   ERROR MESSAGE
   ============================================================ */
export function ErrorMessage({ message }) {
  return (
    <div className="animate-fade-in" style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
      padding: '14px 16px',
      borderRadius: '10px',
      background: 'rgba(239,68,68,0.08)',
      border: '1px solid rgba(239,68,68,0.20)',
    }}>
      <AlertTriangle size={16} color="#f87171" style={{ flexShrink: 0, marginTop: '1px' }} />
      <div>
        <p style={{ fontSize: '13px', fontWeight: '600', color: '#fca5a5', marginBottom: '2px' }}>Unable to load data</p>
        <p style={{ fontSize: '12px', color: '#8b9cbd' }}>{message}</p>
      </div>
    </div>
  );
}

/* ============================================================
   SECTION HEADER
   ============================================================ */
export function SectionHeader({ title, subtitle, children }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      marginBottom: '16px',
      gap: '12px',
    }}>
      <div>
        <h2 style={{
          fontSize: '13px',
          fontWeight: '600',
          color: '#e2e8f0',
          letterSpacing: '-0.01em',
        }}>
          {title}
        </h2>
        {subtitle && (
          <p style={{ fontSize: '11px', color: '#576275', marginTop: '2px' }}>{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

/* ============================================================
   PROGRESS BAR
   ============================================================ */
export function ProgressBar({ value, max = 100, level }) {
  const colors = { HIGH: '#f87171', MEDIUM: '#fbbf24', LOW: '#34d399' };
  const color  = colors[level] || '#3b82f6';
  const pct    = Math.min(((value || 0) / max) * 100, 100);

  return (
    <div style={{
      width: '100%',
      height: '6px',
      borderRadius: '99px',
      background: 'rgba(255,255,255,0.06)',
      overflow: 'hidden',
    }}>
      <div style={{
        height: '100%',
        borderRadius: '99px',
        background: color,
        width: `${pct}%`,
        transition: 'width 0.7s cubic-bezier(0.16, 1, 0.3, 1)',
      }} />
    </div>
  );
}
