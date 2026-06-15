import React, { useState, useRef, useEffect } from 'react'
import announcementSound from './announcent-audio/Announcement sound effect.mp3'

const channel      = new BroadcastChannel('queue-channel')
const STORAGE_KEY  = 'global-queue-number'
const HISTORY_KEY  = 'global-queue-history'
// Per-department ticket counters are stored as  `ticket-<deptId>`

// ── Department catalogue ───────────────────────────────────────────────────
const DEPARTMENTS = [
  { id: 'civil',    label: 'Civil Registry',  sub: 'Birth, marriage, IDs',          icon: 'ti-id-badge'  },
  { id: 'tax',      label: 'Tax & Billing',    sub: 'Payments, clearance',            icon: 'ti-receipt'   },
  { id: 'property', label: 'Real Property',    sub: 'Land, permits',                  icon: 'ti-home'      },
  { id: 'health',   label: 'Health Services',  sub: 'Clinic, medical records',        icon: 'ti-heartbeat' },
  { id: 'business', label: 'Business Permit',  sub: 'Registration, renewal',          icon: 'ti-briefcase' },
  { id: 'records',  label: 'Records',          sub: 'Certificates, docs',             icon: 'ti-file-text' },
]

// ── Styles ─────────────────────────────────────────────────────────────────
const BLUE = '#0c447c'

const styles = {
  page: {
    maxWidth: 480,
    margin: '0 auto',
    padding: '24px 16px',
    fontFamily: 'system-ui, sans-serif',
    color: '#111',
  },
  header: {
    textAlign: 'center',
    marginBottom: '1.5rem',
  },
  orgName: { fontSize: 12, color: '#888', letterSpacing: 2, textTransform: 'uppercase', margin: '0 0 4px' },
  pageTitle: { fontSize: 22, fontWeight: 600, margin: 0 },

  // Department grid
  deptGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 10,
  },
  deptBtn: (selected) => ({
    background: selected ? '#e6f1fb' : '#f5f5f5',
    border: `1.5px solid ${selected ? BLUE : '#e0e0e0'}`,
    borderRadius: 12,
    padding: '14px 12px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    textAlign: 'left',
    transition: 'border-color .15s, background .15s',
  }),
  deptIcon: (selected) => ({
    fontSize: 22,
    color: selected ? BLUE : '#555',
    flexShrink: 0,
  }),
  deptLabel: (selected) => ({
    fontSize: 14,
    fontWeight: 600,
    color: selected ? BLUE : '#111',
    margin: 0,
  }),
  deptSub: { fontSize: 11, color: '#888', marginTop: 2 },

  // Confirm screen
  confirmWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    paddingTop: 32,
    paddingBottom: 16,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: '50%',
    background: '#e6f1fb',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmDept: { fontSize: 22, fontWeight: 700, textAlign: 'center', color: BLUE },
  confirmSub:  { fontSize: 14, color: '#666',  textAlign: 'center' },

  printBtn: {
    padding: '14px 40px',
    fontSize: 16,
    fontWeight: 700,
    background: BLUE,
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#555',
    fontSize: 14,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 0',
    marginBottom: 16,
  },

  // Main queue display
  nowServing: { fontSize: 13, color: '#666', margin: '0 0 6px', fontWeight: 700 },
  queueNum:   { fontSize: 120, fontWeight: 800, margin: 0, lineHeight: 1, color: BLUE },
  counterBadge: {
    display: 'inline-block',
    marginTop: 14,
    background: '#e6f1fb',
    color: BLUE,
    padding: '8px 24px',
    borderRadius: 12,
  },

  // History
  historyWrap: { border: '0.5px solid #ddd', borderRadius: 12, overflow: 'hidden', marginTop: 24 },
  historyHead: {
    display: 'grid',
    gridTemplateColumns: 'auto auto auto',
    justifyContent: 'center',
    gap: 32,
    background: '#f5f5f5',
    fontSize: 12,
    color: '#888',
    padding: '8px 16px',
  },
  historyBody: { maxHeight: 360, overflowY: 'auto' },
  historyRow: (first) => ({
    display: 'grid',
    gridTemplateColumns: 'auto auto auto',
    justifyContent: 'center',
    gap: 32,
    padding: '10px 16px',
    fontSize: 15,
    borderBottom: '0.5px solid #eee',
    fontWeight: first ? 600 : 400,
    background: first ? '#f5f5f5' : 'transparent',
  }),

  incrementBtn: {
    padding: '12px 28px',
    fontSize: 15,
    fontWeight: 700,
    background: BLUE,
    color: '#fff',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
  },
  speakBtn: {
    padding: '12px 20px',
    fontSize: 14,
    background: '#f0f0f0',
    border: 'none',
    borderRadius: 12,
    cursor: 'pointer',
  },
}

// ── Main component ─────────────────────────────────────────────────────────
const QueueContainer = () => {
  // 'departments' | 'confirm' | 'main'
  const [view, setView]       = useState('departments')
  const [selDept, setSelDept] = useState(null)   // chosen department object

  const [queue, setQueue]     = useState(() => Number(localStorage.getItem('global-queue-number')) || 0)
  const [history, setHistory] = useState(() => {
    try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [] }
    catch { return [] }
  })

  const speechQueueRef = useRef([])
  const isSpeakingRef  = useRef(false)

  const params       = new URLSearchParams(window.location.search)
  const counterParam = params.get('counter')
  const myCounter    = counterParam ? Number(counterParam) : null

  // ── Speech ──────────────────────────────────────────────────────────────
  const processQueue = () => {
    if (isSpeakingRef.current || speechQueueRef.current.length === 0) return
    const item = speechQueueRef.current[0]
    if (item.count >= item.times) { speechQueueRef.current.shift(); processQueue(); return }
    isSpeakingRef.current = true
    const speakNow = () => {
      let resolved = false
      const utt = new SpeechSynthesisUtterance(item.text)
      utt.lang = 'en-US'; utt.rate = 1; utt.pitch = 1
      const finish = () => { if (resolved) return; resolved = true; item.count++; isSpeakingRef.current = false; processQueue() }
      utt.onend = finish; utt.onerror = finish
      window.speechSynthesis.speak(utt)
    }
    if (item.playSound && item.count === 0) {
      const audio = new Audio(announcementSound)
      let audioResolved = false
      const finishAudio = () => { if (audioResolved) return; audioResolved = true; speakNow() }
      audio.onended = finishAudio; audio.onerror = finishAudio
      audio.play().catch(finishAudio)
    } else { speakNow() }
  }

  const speak = (text, times = 1, playSound = false) => {
    speechQueueRef.current.push({ text, times, count: 0, playSound })
    processQueue()
  }

  // ── History ─────────────────────────────────────────────────────────────
  const addToHistory = (newValue, counter, dept) => {
    setHistory(prev => {
      const updated = [{ number: newValue, counter, dept }, ...prev]
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated))
      return updated
    })
  }

  useEffect(() => {
    channel.onmessage = (event) => {
      const { newValue, counter, dept } = event.data
      setQueue(newValue)
      addToHistory(newValue, counter, dept)
      if (myCounter !== null && counter === myCounter) {
        speak(`ID number ${newValue}, please proceed to counter ${counter}`)
      }
    }
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setQueue(Number(e.newValue) || 0)
      if (e.key === HISTORY_KEY) {
        try { setHistory(JSON.parse(e.newValue) || []) } catch { setHistory([]) }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // ── Counter staff ────────────────────────────────────────────────────────
  const incrementButton = (counter) => {
    const current  = Number(localStorage.getItem(STORAGE_KEY)) || 0
    const newValue = current + 1
    localStorage.setItem(STORAGE_KEY, newValue)
    setQueue(newValue)
    addToHistory(newValue, counter, null)
    if (counter === myCounter) {
      speak(`ID number ${newValue}, please proceed to counter ${counter}`, 3, true)
    }
    channel.postMessage({ newValue, counter, dept: null })
  }

  // ── Print ticket (with department) ──────────────────────────────────────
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

    const iframe = document.createElement('iframe')
    iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:0;height:0;border:none;'
    document.body.appendChild(iframe)

    const doc = iframe.contentDocument || iframe.contentWindow.document
    doc.open()
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Queue Ticket #${padded}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: 'Courier New', Courier, monospace;
            width: 72mm;
            padding: 8mm 6mm;
            text-align: center;
          }
          .org    { font-size: 8pt; letter-spacing: 2px; text-transform: uppercase; margin-bottom: 2mm; }
          .title  { font-size: 10pt; margin-bottom: 4mm; }
          .dash   { border: none; border-top: 1px dashed #000; margin: 4mm 0; }
          .dept   { font-size: 9pt; color: #333; margin-bottom: 1mm; }
          .deptName { font-size: 11pt; font-weight: 700; margin-bottom: 3mm; }
          .num    { font-size: 64pt; font-weight: 900; line-height: 1; margin: 2mm 0; }
          .label  { font-size: 9pt; margin-bottom: 4mm; }
          .meta   { text-align: left; font-size: 8.5pt; }
          .meta div { display: flex; justify-content: space-between; padding: 1.5mm 0; }
          .footer { font-size: 7.5pt; color: #555; margin-top: 5mm; line-height: 1.6; }
          @media print {
            @page { margin: 0; size: 72mm auto; }
            body  { width: 72mm; }
          }
        </style>
      </head>
      <body>
        <div class="org">City Service Center</div>
        <div class="title">Queue Ticket</div>
        <div class="dash"></div>
        <div class="dept">Department</div>
        <div class="deptName">${dept.label}</div>
        <div class="num">${padded}</div>
        <div class="label">Your queue number</div>
        <div class="dash"></div>
        <div class="meta">
          <div><span>Date</span><span>${dateStr}</span></div>
          <div><span>Time</span><span>${timeStr}</span></div>
          <div><span>Ticket no.</span><span>#${padded}</span></div>
        </div>
        <div class="dash"></div>
        <div class="footer">
          Please wait for your number to be called.<br>
          Thank you for your patience.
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

  // ── Views ────────────────────────────────────────────────────────────────

  // Screen 1 — department picker
  if (view === 'departments') {
    return (
      <div style={styles.page}>
        <div style={styles.header}>
          <p style={styles.orgName}>City Service Center</p>
          <h1 style={styles.pageTitle}>Select a department</h1>
        </div>
        <div style={styles.deptGrid}>
          {DEPARTMENTS.map(dept => (
            <button
              key={dept.id}
              style={styles.deptBtn(selDept?.id === dept.id)}
              onClick={() => { setSelDept(dept); setView('confirm') }}
            >
              <i
                className={`ti ${dept.icon}`}
                style={styles.deptIcon(selDept?.id === dept.id)}
                aria-hidden="true"
              />
              <div>
                <p style={styles.deptLabel(selDept?.id === dept.id)}>{dept.label}</p>
                <p style={styles.deptSub}>{dept.sub}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Counter staff link at bottom */}
        {myCounter !== null && (
          <div style={{ textAlign: 'center', marginTop: 24 }}>
            <button
              onClick={() => setView('main')}
              style={{ background: 'none', border: 'none', color: BLUE, cursor: 'pointer', fontSize: 14 }}
            >
              Go to counter {myCounter} dashboard →
            </button>
          </div>
        )}
      </div>
    )
  }

  // Screen 2 — confirm department + print
  if (view === 'confirm') {
    return (
      <div style={styles.page}>
        <button style={styles.backBtn} onClick={() => setView('departments')}>
          ← Back
        </button>

        <div style={styles.confirmWrap}>
          <div style={styles.iconCircle}>
            <i className={`ti ${selDept.icon}`} style={{ fontSize: 28, color: BLUE }} aria-hidden="true" />
          </div>

          <div style={{ textAlign: 'center' }}>
            <p style={styles.confirmDept}>{selDept.label}</p>
            <p style={styles.confirmSub}>{selDept.sub}</p>
          </div>

          <button
            style={styles.printBtn}
            onClick={() => {
              printTicket(selDept)
              setView('departments')   // return to picker after printing
              setSelDept(null)
            }}
          >
            🖨️ Print ticket
          </button>

          <p style={{ fontSize: 12, color: '#999', textAlign: 'center' }}>
            A ticket will be issued for the <strong>{selDept.label}</strong> queue
          </p>
        </div>
      </div>
    )
  }

  // Screen 3 — main queue display (counter staff + history)
  return (
    <div style={styles.page}>
      {/* Back to kiosk */}
      <button style={styles.backBtn} onClick={() => setView('departments')}>
        ← Kiosk / Get a ticket
      </button>

      {/* Now serving */}
      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <p style={styles.nowServing}>Now serving</p>
        <p style={styles.queueNum}>{queue}</p>
        {myCounter !== null && (
          <div style={styles.counterBadge}>
            <p style={{ fontSize: 11, margin: '0 0 2px', color: BLUE }}>Counter</p>
            <p style={{ fontSize: 22, fontWeight: 600, margin: 0, color: BLUE }}>{myCounter}</p>
          </div>
        )}
      </div>

      {/* Counter staff controls */}
      {myCounter !== null && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: '1.5rem' }}>
          <button style={styles.incrementBtn} onClick={() => incrementButton(myCounter)}>
            Next — Counter {myCounter}
          </button>
          <button style={styles.speakBtn} onClick={() => speak(`Current number is ${queue}`, 1, false)}>
            🔊 Read
          </button>
        </div>
      )}

      {/* History table */}
      <div style={styles.historyWrap}>
        <div style={styles.historyHead}>
          <span>Ticket</span>
          <span>Department</span>
          <span>Counter</span>
        </div>
        <div style={styles.historyBody}>
          {history.map((row, idx) => {
            const dept = row.dept ? DEPARTMENTS.find(d => d.id === row.dept?.id) : null
            return (
              <div
                key={`${row.number}-${row.counter}-${idx}`}
                style={styles.historyRow(idx === 0)}
              >
                <span>{row.number}</span>
                <span style={{ color: '#666' }}>{dept ? dept.label : '—'}</span>
                <span style={{ color: '#666' }}>{row.counter ? `Counter ${row.counter}` : '—'}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default QueueContainer