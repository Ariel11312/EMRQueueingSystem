import React, { useState } from 'react'

const BLUE  = '#0c447c'
const BG    = '#f0f4f8'

const DEPARTMENTS = {
  registration: { label: 'Patient Registration', icon: '📋' },
  consultation:  { label: 'Consultation',         icon: '🩺' },
  laboratory:    { label: 'Laboratory',           icon: '🔬' },
  radiology:     { label: 'Radiology / Imaging',  icon: '🩻' },
  pharmacy:      { label: 'Pharmacy',             icon: '💊' },
  billing:       { label: 'Billing & Cashier',    icon: '🧾' },
  records:       { label: 'Medical Records',      icon: '📁' },
  vaccination:   { label: 'Vaccination',          icon: '💉' },
}

const AdminPage = () => {
  const [counter, setCounter] = useState('')
  const [dept, setDept]       = useState('')

  const ready = counter !== '' && Number(counter) > 0 && dept !== ''

  const handleGo = () => {
    if (!ready) return
    window.location.href = `/counter/?counter=${counter}&dept=${dept}`
  }

  return (
    <div style={{ minHeight: '100vh', background: BG, fontFamily: 'system-ui, sans-serif', display: 'flex', flexDirection: 'column' }}>

      {/* Header */}
      <div style={{ background: BLUE, color: '#fff', padding: '16px 28px' }}>
        <p style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', margin: '0 0 2px', opacity: .6 }}>
          EMR Health Center
        </p>
        <p style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>⚙️ Counter Setup</p>
      </div>

      {/* Card */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{
          background: '#fff',
          border: '1.5px solid #dde3ec',
          borderRadius: 20,
          padding: '36px 32px',
          width: '100%',
          maxWidth: 400,
        }}>
          <p style={{ fontSize: 16, fontWeight: 700, color: '#333', margin: '0 0 24px' }}>
            Open a counter dashboard
          </p>

          {/* Counter number input */}
          <label style={{ fontSize: 12, fontWeight: 600, color: '#888', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            Counter Number
          </label>
          <input
            type="number"
            min="1"
            value={counter}
            onChange={e => setCounter(e.target.value)}
            placeholder="e.g. 3"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1.5px solid #dde3ec',
              borderRadius: 10,
              padding: '12px 14px',
              fontSize: 16,
              fontWeight: 700,
              color: '#222',
              background: '#f7f9fc',
              outline: 'none',
              marginBottom: 20,
            }}
          />

          {/* Department dropdown */}
          <label style={{ fontSize: 12, fontWeight: 600, color: '#888', letterSpacing: 1, textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
            Department
          </label>
          <select
            value={dept}
            onChange={e => setDept(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              border: '1.5px solid #dde3ec',
              borderRadius: 10,
              padding: '12px 14px',
              fontSize: 15,
              color: dept ? '#222' : '#aaa',
              background: '#f7f9fc',
              cursor: 'pointer',
              outline: 'none',
              marginBottom: 28,
            }}
          >
            <option value=''>— Select department —</option>
            {Object.entries(DEPARTMENTS).map(([id, d]) => (
              <option key={id} value={id}>{d.icon} {d.label}</option>
            ))}
          </select>

          {/* Preview */}
          {ready && (
            <div style={{
              background: '#f0f4f8',
              borderRadius: 10,
              padding: '10px 14px',
              fontSize: 13,
              color: '#666',
              marginBottom: 20,
              fontFamily: 'monospace',
            }}>
              /counter/?counter=<strong>{counter}</strong>&dept=<strong>{dept}</strong>
            </div>
          )}

          {/* Go button */}
          <button
            onClick={handleGo}
            disabled={!ready}
            style={{
              width: '100%',
              background: ready ? BLUE : '#e8ecf1',
              color: ready ? '#fff' : '#bbb',
              border: 'none',
              borderRadius: 12,
              padding: '14px 0',
              fontSize: 16,
              fontWeight: 700,
              cursor: ready ? 'pointer' : 'not-allowed',
              transition: 'all 0.15s',
            }}
          >
            Open Counter Dashboard →
          </button>
        </div>
      </div>
    </div>
  )
}

export default AdminPage