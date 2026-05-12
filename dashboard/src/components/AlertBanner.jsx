import React from 'react';

/**
 * AlertBanner — shows a dismissible alert when a parameter exceeds a threshold.
 *
 * Props:
 *   alerts  {Array}  Array of { id, message, level: 'warn'|'alert' }
 *   onDismiss {fn}   Called with alert.id when dismissed
 */
export default function AlertBanner({ alerts = [], onDismiss }) {
  if (alerts.length === 0) return null;

  return (
    <div style={styles.container}>
      {alerts.map((a) => (
        <div
          key={a.id}
          className="fade-in"
          style={{
            ...styles.banner,
            background:  a.level === 'alert' ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
            borderColor: a.level === 'alert' ? 'rgba(239,68,68,0.35)' : 'rgba(245,158,11,0.35)',
          }}
        >
          <span style={{ fontSize: 16 }}>
            {a.level === 'alert' ? '🚨' : '⚠️'}
          </span>
          <span style={styles.msg}>{a.message}</span>
          {onDismiss && (
            <button
              onClick={() => onDismiss(a.id)}
              style={styles.dismiss}
              title="Dismiss"
            >
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: {
    display:       'flex',
    flexDirection: 'column',
    gap:           8,
    marginBottom:  20,
  },
  banner: {
    display:      'flex',
    alignItems:   'center',
    gap:          12,
    padding:      '12px 16px',
    borderRadius: 'var(--radius-sm)',
    border:       '1px solid',
    fontSize:     '0.85rem',
  },
  msg: {
    flex:   1,
    color:  'var(--text-primary)',
    fontWeight: 500,
  },
  dismiss: {
    background: 'transparent',
    border:     'none',
    color:      'var(--text-muted)',
    cursor:     'pointer',
    fontSize:   '0.85rem',
    padding:    '2px 6px',
    borderRadius: 4,
    transition: 'color var(--transition)',
  },
};
