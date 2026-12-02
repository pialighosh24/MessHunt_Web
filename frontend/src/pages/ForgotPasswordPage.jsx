import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { MHApi } from '../services/api'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [alert, setAlert] = useState({ type: '', message: '' })
  const [demoOtp, setDemoOtp] = useState('')

  useEffect(() => { document.title = 'Forgot Password | MessHunt' }, [])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    setAlert({ type: '', message: '' })
    setDemoOtp('')

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setAlert({ type: 'error', message: 'Please enter a valid email address.' })
      return
    }

    setLoading(true)
    try {
      const res = await MHApi.request('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
      })
      setAlert({ type: 'success', message: res.message || 'If an account exists for this email, an OTP has been generated.' })
      if (res.demoMode && res.demoOtp) {
        setDemoOtp(String(res.demoOtp))
      }
      // Allow user to see demo OTP/message, then navigate.
      setTimeout(() => {
        navigate('/verify-reset-otp', { state: { email: normalizedEmail, demoOtp: res.demoOtp || '' } })
      }, res.demoOtp ? 1200 : 800)
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Failed to send OTP. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Forgot Password</h1>
        <p>Enter your registered email address. We&apos;ll generate a demo OTP for password reset.</p>
        <div id="forgotAlert">
          {alert.message && <div className={`alert ${alert.type}`}>{alert.message}</div>}
        </div>
        {demoOtp && (
          <div className="alert success" style={{ marginTop: '10px' }}>
            <strong>Demo OTP – Development Mode</strong>
            <div style={{ fontSize: '1.3rem', letterSpacing: '2px', marginTop: '6px', fontWeight: 700 }}>{demoOtp}</div>
            <div style={{ fontSize: '.85rem', marginTop: '4px' }}>This OTP is shown only for development/demo. It is never exposed in production.</div>
          </div>
        )}
        <form onSubmit={onSubmit} autoComplete="off">
          <label htmlFor="forgotEmail">Registered Email</label>
          <input
            type="email"
            id="forgotEmail"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="form-actions">
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? 'Sending OTP...' : 'Send OTP'}
            </button>
          </div>
        </form>
        <p style={{ marginTop: '12px' }}><a className="inline-link" href="/login">Back to Login</a></p>
      </div>
    </main>
  )
}
