import { useEffect, useRef, useState } from 'react'

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const KEY = 'istom-install-dismissed'
const WEEK = 7 * 24 * 60 * 60 * 1000

// Chrome can fire this very early, so it is captured as soon as this file loads
let saved: BIP | null = null
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); saved = e as BIP; listeners.forEach((f) => f()) })
}

const standalone = () =>
  (typeof matchMedia !== 'undefined' && matchMedia('(display-mode: standalone)').matches) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true
const onIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const phone = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches
const remember = () => { try { localStorage.setItem(KEY, String(Date.now())) } catch { /* ignore */ } }

const ShareIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" /><path d="M8 7l4-4 4 4" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)

export default function InstallPrompt() {
  const [mode, setMode] = useState<'none' | 'android' | 'ios'>('none')
  const [steps, setSteps] = useState(false)
  const alive = useRef(true)

  useEffect(() => {
    alive.current = true
    if (standalone() || !phone()) return
    let last = 0
    try { last = Number(localStorage.getItem(KEY) ?? 0) } catch { /* ignore */ }
    if (Date.now() - last < WEEK) return
    const sync = () => { if (saved && alive.current) setMode('android') }
    sync(); listeners.add(sync)
    const done = () => { remember(); if (alive.current) setMode('none') }
    window.addEventListener('appinstalled', done)
    const t = onIOS() ? window.setTimeout(() => { if (alive.current) setMode('ios') }, 1000) : 0
    return () => { alive.current = false; listeners.delete(sync); window.removeEventListener('appinstalled', done); clearTimeout(t) }
  }, [])

  if (mode === 'none') return null

  const dismiss = () => { remember(); setMode('none') }
  const add = async () => {
    if (!saved) return
    const e = saved; saved = null
    try { await e.prompt(); const c = await e.userChoice; if (c.outcome !== 'accepted') remember() } catch { /* ignore */ }
    setMode('none')
  }

  return (
    <div className="install" role="region" aria-label="Add Istom Foods to your home screen">
      <img src="/icon-192.png" alt="" className="install-icon" />
      <div className="install-text"><b>Add Istom Foods to your home screen</b><span>Order faster, like an app.</span></div>
      <button type="button" className="install-btn" onClick={mode === 'android' ? add : () => setSteps((s) => !s)}>{mode === 'android' ? 'Add' : steps ? 'Hide' : 'How'}</button>
      <button type="button" className="install-x" aria-label="Dismiss" onClick={dismiss}>×</button>
      {mode === 'ios' && steps && (
        <ol className="install-steps">
          <li>Tap the <ShareIcon /> <b>Share</b> button in Safari.</li>
          <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
          <li>Tap <b>Add</b>.</li>
          <li className="install-note">No Share button? Open this page in Safari first.</li>
        </ol>
      )}
    </div>
  )
}
