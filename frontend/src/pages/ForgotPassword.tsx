import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { supabase } from '@/lib/supabase'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: new URL(`${import.meta.env.BASE_URL}?type=recovery`, window.location.origin).toString(),
      })
      if (resetError) throw resetError
      setMessage('If an account exists for that email, a password reset link is on its way. Check your inbox and spam folder.')
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'Could not send a reset link. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-art-panel">
        <span className="eyebrow"><span className="status-dot" /> PEAKFIT / ACCOUNT RECOVERY</span>
        <div className="auth-art-orbit" />
        <p className="auth-art-kicker">ONE STEP<br />BACK IN.</p>
        <span className="auth-art-index">PF—02 / KEEP CLIMBING</span>
      </div>
      <motion.div className="auth-form-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="auth-intro">
          <span className="eyebrow">ACCOUNT RECOVERY</span>
          <h1 className="mt-3 font-display text-4xl tracking-tight">Reset password<span className="text-volt">.</span></h1>
          <p className="mt-2 text-sm text-muted">Enter the email linked to your PeakFit account and we’ll send a reset link.</p>
        </div>
        <Card className="mt-8 p-6">
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              inputMode="email"
              id="forgot-email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(event) => { setError(null); setMessage(null); setEmail(event.target.value) }}
              required
            />
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {message && <p role="status" className="text-sm text-volt">{message}</p>}
            <Button type="submit" disabled={loading} aria-busy={loading} className="mt-2 w-full">
              {loading ? 'Sending link…' : 'Send reset link'}
            </Button>
          </form>
        </Card>
        <p className="mt-6 text-center text-sm text-muted">
          Remember your password?{' '}
          <Link to="/login" className="text-volt hover:underline">Back to log in</Link>
        </p>
      </motion.div>
    </div>
  )
}
