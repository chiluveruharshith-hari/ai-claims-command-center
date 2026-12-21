import React, { useState, useEffect } from 'react';
import { Search, Bell, RefreshCw, Command, ChevronDown, Menu, ShieldCheck, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useSidebar } from '../context/SidebarContext';

const PAGE_META = {
  '/':          { title: 'Dashboard Overview',    crumb: 'Dashboard' },
  '/claims':    { title: 'Claims Queue',           crumb: 'Claims Queue' },
  '/analytics': { title: 'Portfolio Analytics',   crumb: 'Analytics' },
  '/model':     { title: 'Model Insights',         crumb: 'Model Insights' },
};

export default function HeaderBar({ onRefresh, refreshing }) {
  const location = useLocation();
  const { openMobile } = useSidebar();
  const [searchOpen, setSearchOpen] = useState(false);

  const isClaimDetail = location.pathname.startsWith('/claims/') && location.pathname !== '/claims';
  const claimId = isClaimDetail ? location.pathname.split('/claims/')[1] : null;

  const meta = PAGE_META[location.pathname] || {};
  const pageTitle = isClaimDetail ? 'Claim Detail' : (meta.title || 'Dashboard');
  const crumb = isClaimDetail ? claimId : (meta.crumb || 'Dashboard');

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 30,
      height: 'var(--header-height)',
      borderBottom: '1px solid rgba(255,255,255,0.06)',
      background: 'rgba(8, 12, 24, 0.85)',
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: '0 20px',
      gap: '12px',
      flexShrink: 0,
    }}>
      {/* Left: Hamburger (mobile) + Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {/* Mobile hamburger */}
        <button
          onClick={openMobile}
          className="md:hidden"
          aria-label="Open navigation"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '7px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#8b9cbd',
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          <Menu size={15} />
        </button>

        {/* Breadcrumb */}
        <div style={{ minWidth: 0 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '11px',
            color: '#576275',
            marginBottom: '1px',
          }}>
            <span>AI Claims</span>
            <span style={{ color: '#3d4a5c' }}>/</span>
            <span style={{ color: '#8b9cbd' }}>{crumb}</span>
          </div>
          <h1 style={{
            fontSize: '14px',
            fontWeight: '600',
            color: '#f0f4fc',
            letterSpacing: '-0.01em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right: Search + Status + Notifications + User */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>

        {/* Search — desktop */}
        <div className="hidden md:flex" style={{ position: 'relative', alignItems: 'center' }}>
          <Search size={13} style={{ position: 'absolute', left: '10px', color: '#576275', pointerEvents: 'none' }} />
          <input
            type="text"
            readOnly
            placeholder="Search claims..."
            onClick={() => {
              const el = document.getElementById('claims-search-input');
              if (el) el.focus();
              else setSearchOpen(true);
            }}
            style={{
              width: '200px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '8px',
              padding: '6px 32px 6px 32px',
              fontSize: '12px',
              color: '#8b9cbd',
              outline: 'none',
              cursor: 'pointer',
              transition: 'border-color 0.15s',
            }}
            onMouseEnter={e => e.target.style.borderColor = 'rgba(255,255,255,0.12)'}
            onMouseLeave={e => e.target.style.borderColor = 'rgba(255,255,255,0.07)'}
          />
          <div style={{
            position: 'absolute',
            right: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            padding: '2px 5px',
            borderRadius: '4px',
            background: 'rgba(255,255,255,0.05)',
            fontSize: '10px',
            color: '#576275',
            fontFamily: "'JetBrains Mono', monospace",
            pointerEvents: 'none',
          }}>
            <Command size={9} />K
          </div>
        </div>

        {/* Model status badge */}
        <div className="hidden lg:flex" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          padding: '5px 10px',
          borderRadius: '7px',
          background: 'rgba(52,211,153,0.08)',
          border: '1px solid rgba(52,211,153,0.18)',
          fontSize: '11px',
          fontWeight: '500',
          color: '#34d399',
        }}>
          <span style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: '#34d399',
          }} />
          <span>Model Active</span>
        </div>

        {/* Refresh button */}
        {onRefresh && (
          <button
            onClick={onRefresh}
            title="Refresh Data"
            aria-label="Refresh data"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '32px',
              height: '32px',
              borderRadius: '7px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.07)',
              color: '#8b9cbd',
              cursor: 'pointer',
              transition: 'background 0.15s, color 0.15s',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#f0f4fc'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#8b9cbd'; }}
          >
            <RefreshCw size={14} style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none', color: refreshing ? '#60a5fa' : 'inherit' }} />
          </button>
        )}

        {/* Notifications */}
        <button
          aria-label="Notifications"
          style={{
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '32px',
            height: '32px',
            borderRadius: '7px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
            color: '#8b9cbd',
            cursor: 'pointer',
            transition: 'background 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = '#f0f4fc'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = '#8b9cbd'; }}
        >
          <Bell size={14} />
          {/* Notification dot */}
          <span style={{
            position: 'absolute',
            top: '7px',
            right: '7px',
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: '#3b82f6',
            border: '1.5px solid #080c18',
          }} />
        </button>

        {/* Divider */}
        <div style={{ width: '1px', height: '24px', background: 'rgba(255,255,255,0.07)', flexShrink: 0 }} />

        {/* User profile */}
        <button
          aria-label="User profile"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 6px',
            borderRadius: '8px',
            background: 'transparent',
            border: 'none',
            cursor: 'pointer',
            transition: 'background 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          {/* Avatar */}
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '11px',
            fontWeight: '700',
            color: 'white',
            flexShrink: 0,
          }}>
            SA
          </div>
          {/* Name + role — hidden on small screens */}
          <div className="hidden xl:block" style={{ textAlign: 'left', lineHeight: 1.2 }}>
            <p style={{ fontSize: '12px', fontWeight: '600', color: '#e2e8f0' }}>Sarah Jenkins</p>
            <p style={{ fontSize: '10px', color: '#576275' }}>Lead Adjuster</p>
          </div>
          <ChevronDown size={12} color="#576275" className="hidden xl:block" />
        </button>
      </div>
    </header>
  );
}
