import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export default function ResetPassword() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [checkingLink, setCheckingLink] = useState(true)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true

    async function prepareRecovery() {
      try {
        const query = new URLSearchParams(window.location.search)
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const code = query.get('code')
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
          if (exchangeError) throw exchangeError
        } else {
          const accessToken = hash.get('access_token')
          const refreshToken = hash.get('refresh_token')
          if (accessToken && refreshToken) {
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            })
            if (sessionError) throw sessionError
          } else {
            throw new Error('This reset link is missing or expired. Request a new one.')
          }
        }
        if (active) {
          setReady(true)
          window.history.replaceState({}, document.title, window.location.pathname)
        }
      } catch (linkError) {
        if (active) setError(linkError instanceof Error ? linkError.message : 'This reset link is invalid or expired. Request a new one.')
      } finally {
        if (active) setCheckingLink(false)
      }
    }

    void prepareRecovery()
    return () => { active = false }
  }, [])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setMessage(null)
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) throw updateError
      setMessage('Password updated. Taking you back to log in…')
      window.setTimeout(() => navigate('/login', { replace: true }), 1200)
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Could not update your password. Request a new reset link.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-art-panel">
        <span className="eyebrow"><span className="status-dot" /> PEAKFIT / ACCOUNT RECOVERY</span>
        <div className="auth-art-orbit" />
        <p className="auth-art-kicker">BACK TO<br />YOUR WORK.</p>
        <span className="auth-art-index">PF—03 / RESET ACCESS</span>
      </div>
      <motion.div className="auth-form-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="auth-intro">
          <span className="eyebrow">NEW CREDENTIALS</span>
          <h1 className="mt-3 font-display text-4xl tracking-tight">Choose a password<span className="text-volt">.</span></h1>
          <p className="mt-2 text-sm text-muted">Use at least 8 characters for your PeakFit account.</p>
        </div>
        <Card className="mt-8 p-6">
          {checkingLink ? (
            <p role="status" className="text-sm text-muted">Checking your secure reset link…</p>
          ) : ready ? (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              <Input label="New password" type="password" id="reset-password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={(event) => { setError(null); setPassword(event.target.value) }} required />
              <Input label="Confirm password" type="password" id="reset-password-confirm" autoComplete="new-password" minLength={8} maxLength={128} value={confirmPassword} onChange={(event) => { setError(null); setConfirmPassword(event.target.value) }} required />
              {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
              {message && <p role="status" className="text-sm text-volt">{message}</p>}
              <Button type="submit" disabled={loading} aria-busy={loading} className="mt-2 w-full">
                {loading ? 'Updating…' : 'Update password'}
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <p role="alert" className="text-sm text-red-400">{error || 'This reset link is invalid or expired.'}</p>
              <Link to="/forgot-password" className="text-sm text-volt hover:underline">Request another reset link</Link>
            </div>
          )}
        </Card>
        <p className="mt-6 text-center text-sm text-muted">
          <Link to="/login" className="text-volt hover:underline">Back to log in</Link>
        </p>
      </motion.div>
    </div>
  )
}
