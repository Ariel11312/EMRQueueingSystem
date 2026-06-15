import React, { useState, useRef, useEffect, useCallback } from 'react'
import announcementSound from './announcent-audio/Announcement sound effect.mp3'
import { supabase } from '../supabase/SupabaseClient'

const BLUE  = '#0c447c'
const LIGHT = '#e6f1fb'

const DEPARTMENTS = {
  registration: { label: 'Patient Registration',  icon: '📋', prefix: 'RE' },
  consultation:  { label: 'Consultation',           icon: '🩺', prefix: 'CO' },
  laboratory:    { label: 'Laboratory',             icon: '🔬', prefix: 'LA' },
  radiology:     { label: 'Radiology / Imaging',    icon: '🩻', prefix: 'RA' },
  pharmacy:      { label: 'Pharmacy',               icon: '💊', prefix: 'PH' },
  billing:       { label: 'Billing & Cashier',      icon: '🧾', prefix: 'BI' },
  records:       { label: 'Medical Records',        icon: '📁', prefix: 'MR' },
  vaccination:   { label: 'Vaccination',            icon: '💉', prefix: 'VA' },
}

// ── Pure display tile ─────────────────────────────────────────────────────────
const DeptDisplayTile = ({ label, icon, prefix, current }) => {
  const ticketDisplay = `${prefix}-${String(current).padStart(3, '0')}`
  return (
    <div style={{
      background: 'rgba(255,255,255,0.1)',
      borderRadius: 16,
      padding: '20px 16px',
      textAlign: 'center',
      border: '1px solid rgba(255,255,255,0.2)',
    }}>
      <p style={{ fontSize: 22, margin: '0 0 6px' }}>{icon}</p>
      <p style={{
        fontSize: 11,
        color: 'rgba(255,255,255,0.6)',
        margin: '0 0 8px',
        letterSpacing: 1,
        textTransform: 'uppercase',
      }}>{label}</p>
      <p style={{
        fontSize: 36,
        fontWeight: 900,
        color: '#fff',
        margin: 0,
        letterSpacing: 2,
      }}>{ticketDisplay}</p>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
const CounterPage = () => {
  const params    = new URLSearchParams(window.location.search)
  const myCounter = Number(params.get('counter')) || null
  const deptId    = params.get('dept') || null
  const dept      = deptId ? DEPARTMENTS[deptId] : null

  const speechQueueRef   = useRef([])
  const isSpeakingRef    = useRef(false)
  const audioUnlockedRef = useRef(false)
  const processQueueRef  = useRef(null)  // stable ref to avoid stale closures

  const [queue, setQueue]         = useState(0)
  const [history, setHistory]     = useState([])
  const [deptQueues, setDeptQueues] = useState(() =>
    Object.fromEntries(Object.keys(DEPARTMENTS).map(id => [id, 0]))
  )
  const [audioUnlocked, setAudioUnlocked] = useState(false)
  const [calling, setCalling]     = useState(false)

  // ── Speech engine ─────────────────────────────────────────────────────────
  // Use a ref so recursion always calls the latest version, never a stale closure
  processQueueRef.current = () => {
    if (isSpeakingRef.current || speechQueueRef.current.length === 0) return
    const item = speechQueueRef.current[0]

    // This repetition is done — move to next item
    if (item.count >= item.times) {
      speechQueueRef.current.shift()
      processQueueRef.current()
      return
    }

    isSpeakingRef.current = true

    const speakNow = () => {
      let resolved = false
      const utt = new SpeechSynthesisUtterance(item.text)
      utt.lang  = 'en-US'
      utt.rate  = 0.9
      utt.pitch = 1
      const done = () => {
        if (resolved) return
        resolved = true
        item.count++
        isSpeakingRef.current = false
        // Small gap between repetitions so it doesn't sound run-together
        setTimeout(() => processQueueRef.current(), item.count < item.times ? 400 : 0)
      }
      utt.onend   = done
      utt.onerror = done
      window.speechSynthesis.speak(utt)
    }

    // Play chime only on the very first repetition of the first item
    if (item.playSound && item.count === 0) {
      const audio = new Audio(announcementSound)
      let ar = false
      const fa = () => {
        if (ar) return
        ar = true
        speakNow()
      }
      audio.onended = fa
      audio.onerror = fa
      audio.play().catch(fa)
    } else {
      speakNow()
    }
  }

  const processQueue = useCallback(() => processQueueRef.current(), [])

  const speak = useCallback((text, times = 1, playSound = false) => {
    if (!audioUnlockedRef.current) return
    speechQueueRef.current.push({ text, times, count: 0, playSound })
    processQueueRef.current()
  }, [])

  // ── Unlock audio on first user gesture ───────────────────────────────────
  const unlock = useCallback(() => {
    if (audioUnlockedRef.current) return
    const utt = new SpeechSynthesisUtterance('')
    window.speechSynthesis.speak(utt)
    const audio = new Audio(announcementSound)
    audio.volume = 0
    audio.play().catch(() => {})
    audioUnlockedRef.current = true
    setAudioUnlocked(true)
  }, [])

  // ── Extracted load functions (stable refs, callable anywhere) ─────────────
  const loadQueueState = useCallback(async () => {
    if (!deptId) return
    const { data, error } = await supabase
      .from('queue_state')
      .select('current_number')
      .eq('dept_id', deptId)
      .maybeSingle()

    if (error) {
      console.error('Error loading queue state:', error)
    } else if (data) {
      setQueue(data.current_number)
    }
  }, [deptId])

  const loadHistory = useCallback(async () => {
    if (!deptId) return
    const { data, error } = await supabase
      .from('queue_calls')
      .select('ticket_num, counter')
      .eq('dept_id', deptId)
      .order('called_at', { ascending: false })
      .limit(50)

    if (error) {
      console.error('Error loading history:', error)
    } else if (data) {
      setHistory(data.map(row => ({ ticketNum: row.ticket_num, counter: row.counter })))
    }
  }, [deptId])

  const loadAllQueues = useCallback(async () => {
    const { data, error } = await supabase
      .from('queue_state')
      .select('dept_id, current_number')

    if (error) {
      console.error('Error loading all queues:', error)
      return
    }

    if (data && data.length > 0) {
      setDeptQueues(prev => {
        const next = { ...prev }
        data.forEach(row => { next[row.dept_id] = row.current_number })
        return next
      })
    } else {
      // queue_state table is empty — seed default rows for all departments
      console.warn('queue_state is empty — seeding defaults')
      const seeds = Object.keys(DEPARTMENTS).map(id => ({
        dept_id: id,
        current_number: 0,
      }))
      const { error: upsertError } = await supabase
        .from('queue_state')
        .upsert(seeds, { onConflict: 'dept_id' })
      if (upsertError) console.error('Seed upsert failed:', upsertError)
    }
  }, [])

  // ── DISPLAY BOARD: load totals + subscribe to every department ────────────
  useEffect(() => {
    if (myCounter || deptId) return

    loadAllQueues()

    const stateChannel = supabase
      .channel('display-queue-state')
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'queue_state',
      }, (payload) => {
        const { dept_id, current_number } = payload.new
        setDeptQueues(prev => ({ ...prev, [dept_id]: current_number }))
      })
      .subscribe()

    const callsChannel = supabase
      .channel('display-queue-calls')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'queue_calls',
      }, (payload) => {
        const { ticket_num, counter } = payload.new
        speak(`Ticket number ${ticket_num}, please proceed to counter ${counter}`, 3, true)
      })
      .subscribe()

    return () => {
      supabase.removeChannel(stateChannel)
      supabase.removeChannel(callsChannel)
    }
  }, [myCounter, deptId, loadAllQueues, speak])

  // ── COUNTER MODE: load own state/history + subscribe ─────────────────────
  useEffect(() => {
    if (!myCounter || !deptId) return

    loadQueueState()
    loadHistory()

    const channel = supabase
      .channel(`counter-${deptId}-${myCounter}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'queue_state',
        filter: `dept_id=eq.${deptId}`,
      }, (payload) => {
        setQueue(payload.new.current_number)
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'queue_calls',
        filter: `dept_id=eq.${deptId}`,
      }, (payload) => {
        const { ticket_num, counter } = payload.new
        // Optimistically prepend to history without waiting for a reload
        setHistory(prev => {
          const alreadyExists = prev.some(r => r.ticketNum === ticket_num)
          if (alreadyExists) return prev
          return [{ ticketNum: ticket_num, counter }, ...prev]
        })
        if (counter === myCounter) {
          speak(`Ticket number ${ticket_num}, please proceed to counter ${counter}`, 3, true)
        }
      })
      .subscribe((status) => {
        console.log('Subscription status:', status)
      })

    return () => {
      supabase.removeChannel(channel)
    }
  }, [myCounter, deptId, loadQueueState, loadHistory, speak])

  // ── Call next ─────────────────────────────────────────────────────────────
  const callNext = async () => {
    if (!audioUnlockedRef.current) unlock()
    if (!myCounter || !deptId || !dept || calling) return

    setCalling(true)

    const rpcParams = {
      p_counter: myCounter,
      p_dept_id: deptId,
      p_prefix: dept.prefix,
    }

    const { data, error } = await supabase.rpc('call_next_ticket', rpcParams)

    if (error) {
      console.error('call_next_ticket failed:', error)
      alert(`Error: ${error.message}`)
    } else {
      console.log('call_next_ticket success:', data)
      // Manually refresh both state and history as fallback
      // in case realtime subscription doesn't fire (RLS, latency, etc.)
      await Promise.all([loadQueueState(), loadHistory()])
    }

    setCalling(false)
  }

  const repeatAnnouncement = () => {
    if (!audioUnlockedRef.current) unlock()
    const ticketDisplay = `${dept.prefix}-${String(queue).padStart(3, '0')}`
    speak(`Now serving ticket ${ticketDisplay} at counter ${myCounter}`, 1, false)
  }

  // ── Invalid dept guard ────────────────────────────────────────────────────
  if (deptId && !dept) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui',
      }}>
        <p style={{ color: '#c00' }}>
          Unknown department: <strong>{deptId}</strong>
        </p>
      </div>
    )
  }

  // ── DISPLAY BOARD (/counter — no params) ──────────────────────────────────
  if (!myCounter && !deptId) {
    return (
      <div style={{
        minHeight: '100vh',
        background: BLUE,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
        padding: '40px 16px',
      }}>

        {/* Audio unlock overlay */}
        {!audioUnlocked && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
          }}>
            <p style={{ color: '#fff', fontSize: 20, marginBottom: 8, fontWeight: 700 }}>
              EMR Health Center
            </p>
            <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14, marginBottom: 32 }}>
              Display Board — Queue Announcements
            </p>
            <button
              onClick={unlock}
              style={{
                background: '#fff',
                color: BLUE,
                border: 'none',
                borderRadius: 16,
                padding: '20px 56px',
                fontSize: 18,
                fontWeight: 800,
                cursor: 'pointer',
                letterSpacing: 1,
              }}
            >
              🔊 Activate Sound
            </button>
            <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, marginTop: 16 }}>
              Tap once to enable voice announcements
            </p>
          </div>
        )}

        <p style={{
          fontSize: 12,
          letterSpacing: 3,
          textTransform: 'uppercase',
          color: 'rgba(255,255,255,0.6)',
          margin: '0 0 6px',
          fontWeight: 600,
        }}>
          EMR Health Center
        </p>
        <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.4)', margin: '0 0 40px', letterSpacing: 1 }}>
          Now Serving
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          width: '100%',
          maxWidth: 800,
        }}>
          {Object.entries(DEPARTMENTS).map(([id, d]) => (
            <DeptDisplayTile
              key={id}
              label={d.label}
              icon={d.icon}
              prefix={d.prefix}
              current={deptQueues[id] ?? 0}
            />
          ))}
        </div>
      </div>
    )
  }

  // ── COUNTER DASHBOARD (/counter?counter=N&dept=X) ─────────────────────────
  const ticketDisplay = `${dept.prefix}-${String(queue).padStart(3, '0')}`

  return (
    <div style={{ minHeight: '100vh', background: '#f0f4f8', fontFamily: 'system-ui, sans-serif' }}>

      <div style={{
        background: BLUE,
        color: '#fff',
        padding: '14px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <p style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', margin: '0 0 2px', opacity: .7 }}>
            EMR Health Center
          </p>
          <p style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>{dept.icon} {dept.label}</p>
        </div>
        <div style={{
          background: 'rgba(255,255,255,.15)',
          borderRadius: 10,
          padding: '8px 20px',
          textAlign: 'center',
        }}>
          <p style={{ fontSize: 10, margin: '0 0 1px', opacity: .8 }}>Counter</p>
          <p style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>{myCounter}</p>
        </div>
      </div>

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '32px 16px' }}>

        <div style={{
          background: '#fff',
          borderRadius: 20,
          border: '1.5px solid #dde3ec',
          padding: '32px 24px',
          textAlign: 'center',
          marginBottom: 20,
        }}>
          <p style={{
            fontSize: 13,
            color: '#888',
            fontWeight: 600,
            margin: '0 0 4px',
            letterSpacing: 1,
            textTransform: 'uppercase',
          }}>Now serving</p>
          <p style={{
            fontSize: 80,
            fontWeight: 900,
            color: BLUE,
            margin: '0 0 8px',
            lineHeight: 1,
            letterSpacing: 2,
          }}>{ticketDisplay}</p>
          <p style={{ fontSize: 13, color: '#aaa', margin: 0 }}>
            {dept.label} — Counter {myCounter}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
          <button
            onClick={callNext}
            disabled={calling}
            style={{
              flex: 1,
              background: calling ? '#7a9fc0' : BLUE,
              color: '#fff',
              border: 'none',
              borderRadius: 14,
              padding: '18px 0',
              fontSize: 17,
              fontWeight: 700,
              cursor: calling ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
            }}
          >
            {calling ? '⏳ Calling…' : '▶ Call next'}
          </button>
          <button
            onClick={repeatAnnouncement}
            style={{
              background: '#fff',
              border: '1.5px solid #dde3ec',
              borderRadius: 14,
              padding: '18px 20px',
              fontSize: 15,
              cursor: 'pointer',
              color: '#555',
            }}
            title="Repeat announcement"
          >
            🔊
          </button>
        </div>

        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #dde3ec', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid #eee' }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: '#333', margin: 0 }}>
              Call history — {dept.label}
            </p>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            padding: '8px 20px',
            background: '#f7f9fc',
            fontSize: 12,
            color: '#999',
            fontWeight: 600,
          }}>
            <span>Ticket</span><span>Counter</span>
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {history.length === 0 && (
              <p style={{ padding: '20px', textAlign: 'center', fontSize: 13, color: '#bbb', margin: 0 }}>
                No calls yet today
              </p>
            )}
            {history.map((row, idx) => (
              <div
                key={`${row.ticketNum}-${idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  padding: '12px 20px',
                  fontSize: 15,
                  borderBottom: idx !== history.length - 1 ? '0.5px solid #f0f0f0' : 'none',
                  fontWeight: idx === 0 ? 700 : 400,
                  background: idx === 0 ? LIGHT : 'transparent',
                }}
              >
                <span style={{ color: idx === 0 ? BLUE : '#333', letterSpacing: 1 }}>{row.ticketNum}</span>
                <span style={{ color: '#777' }}>Counter {row.counter}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CounterPage