import React, { useState } from 'react'

const STORAGE_KEY = 'global-queue-number'

const DEPARTMENTS = [
  { id: 'registration',  label: 'Patient Registration',  sub: 'New & returning patients',      icon: '📋' },
  { id: 'consultation',  label: 'Consultation',           sub: 'Doctor visit, check-up',         icon: '🩺' },
  { id: 'laboratory',    label: 'Laboratory',             sub: 'Blood test, urinalysis, culture', icon: '🔬' },
  { id: 'radiology',     label: 'Radiology / Imaging',    sub: 'X-ray, ultrasound, ECG',         icon: '🩻' },
  { id: 'pharmacy',      label: 'Pharmacy',               sub: 'Prescription & medicines',        icon: '💊' },
  { id: 'billing',       label: 'Billing & Cashier',      sub: 'Payment, PhilHealth, HMO',       icon: '🧾' },
  { id: 'records',       label: 'Medical Records',        sub: 'EMR, certificates, referrals',   icon: '📁' },
  { id: 'vaccination',   label: 'Vaccination',            sub: 'Immunization, flu shots',         icon: '💉' },
]

const BLUE  = '#0c447c'
const LIGHT = '#e6f1fb'

const printTicket = (dept) => {
  const currentServing = Number(localStorage.getItem(STORAGE_KEY)) || 0
  const ticketKey      = `ticket-${dept.id}`
  const lastTicket     = Number(localStorage.getItem(ticketKey)) || 0
  const newValue       = Math.max(currentServing, lastTicket) + 1
  localStorage.setItem(ticketKey, newValue)

  const now     = new Date()
  const dateStr = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
  const padded  = String(newValue).padStart(3, '0')

  const prefix  = dept.id.slice(0, 2).toUpperCase()   // e.g. RE, CO, LA …
  const ticketNum = `${prefix}-${padded}`

  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:none;'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow.document
  doc.open()
  doc.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Queue Ticket ${ticketNum}</title>
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          font-family: 'Courier New', Courier, monospace;
          width: 72mm;
          padding: 8mm 6mm;
          text-align: center;
        }
        .org      { font-size: 8pt; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 1mm; }
        .subtitle { font-size: 7.5pt; color: #555; margin-bottom: 2mm; }
        .title    { font-size: 10pt; font-weight: 700; margin-bottom: 4mm; }
        .dash     { border: none; border-top: 1px dashed #000; margin: 4mm 0; }
        .deptLbl  { font-size: 8pt; color: #555; margin-bottom: 1mm; }
        .deptName { font-size: 12pt; font-weight: 700; margin-bottom: 3mm; }
        .num      { font-size: 54pt; font-weight: 900; line-height: 1; margin: 2mm 0; letter-spacing: 2px; }
        .label    { font-size: 9pt; margin-bottom: 4mm; }
        .meta     { text-align: left; font-size: 8.5pt; }
        .meta div { display: flex; justify-content: space-between; padding: 1.5mm 0; border-bottom: 0.5px solid #eee; }
        .footer   { font-size: 7.5pt; color: #555; margin-top: 5mm; line-height: 1.7; }
        .notice   { font-size: 7pt; color: #888; margin-top: 3mm; font-style: italic; }
        @media print {
          @page { margin: 0; size: 72mm auto; }
          body  { width: 72mm; }
        }
      </style>
    </head>
    <body>
      <div class="org">EMR Health Center</div>
      <div class="subtitle">Electronic Medical Records System</div>
      <div class="title">Patient Queue Ticket</div>
      <div class="dash"></div>
      <div class="deptLbl">Service Window</div>
      <div class="deptName">${dept.icon}&nbsp;&nbsp;${dept.label}</div>
      <div class="num">${ticketNum}</div>
      <div class="label">Your queue number</div>
      <div class="dash"></div>
      <div class="meta">
        <div><span>Date</span><span>${dateStr}</span></div>
        <div><span>Time issued</span><span>${timeStr}</span></div>
        <div><span>Department</span><span>${dept.label}</span></div>
        <div><span>Ticket no.</span><span>${ticketNum}</span></div>
      </div>
      <div class="dash"></div>
      <div class="footer">
        Please wait for your number to be called.<br>
        Keep this ticket with you at all times.<br>
        Thank you for your patience.
      </div>
      <div class="notice">
        This ticket is non-transferable.<br>
        Valid for today's service only.
      </div>
    </body>
    </html>
  `)
  doc.close()

  iframe.onload = () => {
    iframe.contentWindow.focus()
    iframe.contentWindow.print()
    setTimeout(() => document.body.removeChild(iframe), 1000)
  }
}

const KioskPage = () => {
  const [view, setView]       = useState('select')
  const [selDept, setSelDept] = useState(null)

  // ── Select screen ──────────────────────────────────────────────────────────
  if (view === 'select') {
    return (
      <div style={{ minHeight: '100vh', background: '#f0f5fb', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px' }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: BLUE, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, margin: '0 auto 14px' }}>
            🏥
          </div>
          <p style={{ fontSize: 11, color: '#888', letterSpacing: 3, textTransform: 'uppercase', margin: '0 0 6px' }}>
            EMR Health Center
          </p>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: BLUE, margin: '0 0 6px' }}>
            Patient Queueing System
          </h1>
          <p style={{ fontSize: 14, color: '#666', margin: 0 }}>
            Select the service window you need
          </p>
        </div>

        {/* Department grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, width: '100%', maxWidth: 540 }}>
          {DEPARTMENTS.map(dept => (
            <button
              key={dept.id}
              onClick={() => { setSelDept(dept); setView('confirm') }}
              style={{
                background: '#fff',
                border: '1.5px solid #dde4ef',
                borderRadius: 16,
                padding: '18px 14px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 8,
                textAlign: 'left',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = BLUE; e.currentTarget.style.background = LIGHT }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#dde4ef'; e.currentTarget.style.background = '#fff' }}
            >
              <span style={{ fontSize: 26 }}>{dept.icon}</span>
              <div>
                <p style={{ fontSize: 14, fontWeight: 700, color: '#111', margin: '0 0 3px' }}>{dept.label}</p>
                <p style={{ fontSize: 11, color: '#888', margin: 0 }}>{dept.sub}</p>
              </div>
            </button>
          ))}
        </div>

        <p style={{ marginTop: 28, fontSize: 12, color: '#aaa' }}>
          Tap a service window to get your ticket
        </p>
      </div>
    )
  }

  // ── Confirm screen ─────────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: '100vh', background: '#f0f5fb', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px 16px' }}>

      <button
        onClick={() => { setView('select'); setSelDept(null) }}
        style={{ position: 'absolute', top: 24, left: 24, background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#555', display: 'flex', alignItems: 'center', gap: 4 }}
      >
        ← Back
      </button>

      <div style={{ background: '#fff', borderRadius: 20, border: '1.5px solid #dde4ef', padding: '40px 32px', width: '100%', maxWidth: 380, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>

        <div style={{ width: 72, height: 72, borderRadius: '50%', background: LIGHT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
          {selDept.icon}
        </div>

        <div>
          <p style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#aaa', margin: '0 0 6px' }}>Service Window</p>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: BLUE, margin: '0 0 4px' }}>{selDept.label}</h2>
          <p style={{ fontSize: 13, color: '#777', margin: 0 }}>{selDept.sub}</p>
        </div>

        <hr style={{ width: '100%', border: 'none', borderTop: '1px dashed #dde4ef', margin: '4px 0' }} />

        <div style={{ background: '#f7f9fc', borderRadius: 12, padding: '12px 20px', width: '100%' }}>
          <p style={{ fontSize: 11, color: '#999', margin: '0 0 4px' }}>Ticket prefix for this window</p>
          <p style={{ fontSize: 22, fontWeight: 800, color: BLUE, margin: 0, letterSpacing: 2 }}>
            {selDept.id.slice(0, 2).toUpperCase()}-XXX
          </p>
        </div>

        <button
          onClick={() => {
            printTicket(selDept)
            setView('select')
            setSelDept(null)
          }}
          style={{ background: BLUE, color: '#fff', border: 'none', borderRadius: 12, padding: '16px 40px', fontSize: 16, fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, width: '100%', justifyContent: 'center' }}
        >
          🖨️ Print my ticket
        </button>

        <p style={{ fontSize: 11, color: '#aaa', margin: 0 }}>
          A numbered ticket will print for this service window
        </p>
      </div>
    </div>
  )
}

export default KioskPage