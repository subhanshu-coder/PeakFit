import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import GoogleSignInButton from '@/components/GoogleSignInButton'

export default function Signup() {
  const navigate = useNavigate()
  const setSession = useAuthStore((s) => s.setSession)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', { name, email, password })
      if (data.token && data.refreshToken && data.user) {
        setSession(data.token, data.user, data.refreshToken)
        navigate('/dashboard')
      } else {
        setNotice('If email confirmation is enabled, Supabase will send a confirmation link. Check your inbox and spam folder. You can request another link from the login page.')
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-art-panel auth-art-signup">
        <span className="eyebrow"><span className="status-dot" /> THE WORK IS YOURS</span>
        <div className="auth-art-orbit" />
        <p className="auth-art-kicker">A STRONGER<br />YOU, IN MOTION.</p>
        <span className="auth-art-index">PF—02 / BEGIN THE CLIMB</span>
      </div>
      <motion.div className="auth-form-panel" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
        <div className="auth-intro"><span className="eyebrow">YOUR STORY STARTS HERE</span><h1 className="mt-3 font-display text-4xl tracking-tight">Create your account<span className="text-volt">.</span></h1>
        <p className="mt-2 text-sm text-muted">A personal training system, built around you.</p></div>

        <Card className="mt-8 p-6">
          <GoogleSignInButton onError={setError} />
          <div className="my-5 flex items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-muted">
            <span className="h-px flex-1 bg-line" />
            <span>or sign up with email</span>
            <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <Input label="Name" id="signup-name" maxLength={80} autoComplete="name" value={name} onChange={(e) => { setError(null); setName(e.target.value) }} required />
            <Input
              label="Email"
              type="email"
              id="signup-email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              id="signup-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
            {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
            {notice && <p role="status" className="text-sm text-volt">{notice}</p>}
            <Button type="submit" disabled={loading} aria-busy={loading} className="mt-2 w-full">
              {loading ? 'Creating account…' : 'Create Account'}
            </Button>
          </form>
        </Card>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link to="/login" className="text-volt hover:underline">
            Log in
          </Link>
        </p>
      </motion.div>
    </div>
  )
}

