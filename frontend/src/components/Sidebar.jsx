import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, BarChart2, Cpu, Shield,
  ChevronLeft, ChevronRight, Zap, Activity, X
} from 'lucide-react';
import { useSidebar } from '../context/SidebarContext';

const navGroups = [
  {
    title: 'OPERATIONS',
    items: [
      { to: '/',         icon: LayoutDashboard, label: 'Dashboard Overview',   exact: true },
      { to: '/claims',   icon: FileText,        label: 'Claims Queue',          badge: '1K' },
    ]
  },
  {
    title: 'ANALYTICS',
    items: [
      { to: '/analytics', icon: BarChart2, label: 'Portfolio Analytics' },
      { to: '/model',     icon: Cpu,       label: 'Model Insights',   tag: 'RF v1.2' },
    ]
  }
];

export default function Sidebar() {
  const { collapsed, mobileOpen, toggleCollapsed, closeMobile } = useSidebar();

  return (
    <aside className="sidebar">
      {/* ── Brand Header ─────────────────────────────── */}
      <div
        style={{
          padding: '14px 12px',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          minHeight: 'var(--header-height)',
          gap: '8px',
        }}
      >
        {/* Logo mark + name */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', overflow: 'hidden', flex: 1 }}>
          <div style={{
            flexShrink: 0,
            width: '34px',
            height: '34px',
            borderRadius: '10px',
            background: 'linear-gradient(135deg, #3b82f6 0%, #6366f1 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 12px rgba(59,130,246,0.25)',
            position: 'relative',
          }}>
            <Shield size={16} color="white" />
            <span style={{
              position: 'absolute',
              top: '-2px',
              right: '-2px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#34d399',
              border: '2px solid #080c18',
            }} />
          </div>

          {!collapsed && (
            <div style={{ overflow: 'hidden', lineHeight: 1.2 }}>
              <div style={{
                fontSize: '13px',
                fontWeight: '700',
                color: '#f0f4fc',
                letterSpacing: '-0.02em',
                whiteSpace: 'nowrap',
              }}>
                AI Claims
              </div>
              <div style={{
                fontSize: '9px',
                fontWeight: '600',
                color: '#576275',
                letterSpacing: '0.10em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
              }}>
                COMMAND CENTER
              </div>
            </div>
          )}
        </div>

        {/* Collapse toggle — desktop */}
        <button
          onClick={toggleCollapsed}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden md:flex"
          style={{
            flexShrink: 0,
            width: '26px',
            height: '26px',
            borderRadius: '6px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            color: '#64748b',
            transition: 'background 0.15s, color 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.09)'; e.currentTarget.style.color = '#f0f4fc'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#64748b'; }}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed
            ? <ChevronRight size={13} />
            : <ChevronLeft size={13} />
          }
        </button>

        {/* Close button — mobile */}
        {mobileOpen && (
          <button
            onClick={closeMobile}
            className="md:hidden"
            style={{
              flexShrink: 0,
              width: '26px',
              height: '26px',
              borderRadius: '6px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#64748b',
            }}
            aria-label="Close sidebar"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* ── Navigation ───────────────────────────────── */}
      <nav
        style={{
          flex: 1,
          padding: collapsed ? '12px 8px' : '12px 8px',
          overflowY: 'auto',
          overflowX: 'hidden',
        }}
        aria-label="Main navigation"
      >
        {navGroups.map((group, gi) => (
          <div key={gi} style={{ marginBottom: '20px' }}>
            {/* Group label — hidden when collapsed */}
            {!collapsed && (
              <p style={{
                fontSize: '10px',
                fontWeight: '600',
                color: '#3d4a5c',
                letterSpacing: '0.10em',
                textTransform: 'uppercase',
                padding: '0 10px',
                marginBottom: '4px',
              }}>
                {group.title}
              </p>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {group.items.map(({ to, icon: Icon, label, exact, badge, tag }) => (
                <div key={to} className="tooltip-wrapper">
                  <NavLink
                    to={to}
                    end={exact}
                    onClick={() => { if (mobileOpen) closeMobile(); }}
                    className={({ isActive }) =>
                      isActive
                        ? 'nav-item-active'
                        : 'nav-item'
                    }
                    style={({ isActive }) => ({
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: collapsed ? '9px' : '8px 10px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      fontSize: '13px',
                      fontWeight: isActive ? '600' : '500',
                      transition: 'background 0.15s, color 0.15s',
                      justifyContent: collapsed ? 'center' : 'flex-start',
                      background: isActive ? 'rgba(59,130,246,0.12)' : 'transparent',
                      color: isActive ? '#93c5fd' : '#8b9cbd',
                      border: `1px solid ${isActive ? 'rgba(59,130,246,0.20)' : 'transparent'}`,
                      position: 'relative',
                    })}
                  >
                    {({ isActive }) => (
                      <>
                        {/* Active indicator bar */}
                        {isActive && (
                          <span style={{
                            position: 'absolute',
                            left: 0,
                            top: '6px',
                            bottom: '6px',
                            width: '3px',
                            borderRadius: '0 3px 3px 0',
                            background: '#3b82f6',
                          }} />
                        )}

                        {/* Icon */}
                        <Icon
                          size={16}
                          style={{
                            flexShrink: 0,
                            color: isActive ? '#60a5fa' : '#576275',
                          }}
                        />

                        {/* Label + badge — only in expanded mode */}
                        {!collapsed && (
                          <>
                            <span style={{ flex: 1, truncate: true, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {label}
                            </span>
                            {badge && (
                              <span style={{
                                fontSize: '10px',
                                fontWeight: '600',
                                padding: '1px 7px',
                                borderRadius: '99px',
                                background: isActive ? 'rgba(59,130,246,0.20)' : 'rgba(255,255,255,0.06)',
                                color: isActive ? '#93c5fd' : '#576275',
                                fontFamily: "'JetBrains Mono', monospace",
                              }}>
                                {badge}
                              </span>
                            )}
                            {tag && (
                              <span style={{
                                fontSize: '9px',
                                fontWeight: '600',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                background: 'rgba(99,102,241,0.12)',
                                color: '#a5b4fc',
                                border: '1px solid rgba(99,102,241,0.20)',
                                fontFamily: "'JetBrains Mono', monospace",
                              }}>
                                {tag}
                              </span>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </NavLink>

                  {/* Tooltip — only shown when collapsed */}
                  {collapsed && <span className="tooltip">{label}</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* ── AI Copilot Status Footer ──────────────────── */}
      <div style={{
        padding: collapsed ? '12px 8px' : '12px',
        borderTop: '1px solid rgba(255,255,255,0.06)',
        flexShrink: 0,
      }}>
        {collapsed ? (
          /* Collapsed: just an active dot icon */
          <div className="tooltip-wrapper" style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={{
              width: '34px',
              height: '34px',
              borderRadius: '8px',
              background: 'rgba(52,211,153,0.08)',
              border: '1px solid rgba(52,211,153,0.18)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Activity size={15} color="#34d399" />
            </div>
            <span className="tooltip">AI Copilot Active · RF v1.2</span>
          </div>
        ) : (
          /* Expanded: full copilot panel */
          <div style={{
            background: 'rgba(13,19,38,0.80)',
            border: '1px solid rgba(52,211,153,0.15)',
            borderRadius: '10px',
            padding: '12px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: '600',
                color: '#34d399',
                letterSpacing: '0.04em',
              }}>
                <Zap size={11} />
                AI COPILOT
              </span>
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '10px',
                fontWeight: '500',
                color: '#34d399',
              }}>
                <span style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: '#34d399',
                  animation: 'pulse 2s infinite',
                }} />
                Active
              </span>
            </div>
            <p style={{ fontSize: '11px', color: '#576275', lineHeight: 1.5, marginBottom: '8px' }}>
              Automated triage assistance enabled. Human approval required.
            </p>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '8px',
              borderTop: '1px solid rgba(255,255,255,0.04)',
            }}>
              <span style={{ fontSize: '10px', color: '#3d4a5c', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Activity size={9} color="#34d399" />
                Latency: 12ms
              </span>
              <span style={{
                fontSize: '10px',
                color: '#818cf8',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: '600',
              }}>
                RF v1.2
              </span>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
