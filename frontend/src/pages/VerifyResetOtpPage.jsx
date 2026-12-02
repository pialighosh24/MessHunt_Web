import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MHApi } from '../services/api'

export default function VerifyResetOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const initialEmail = String(location.state?.email || '').trim().toLowerCase()
  const [email] = useState(initialEmail)
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [alert, setAlert] = useState(() => (
    initialEmail ? { type: '', message: '' } : { type: 'error', message: 'Email is missing. Please start from Forgot Password.' }
  ))
  const [demoOtp, setDemoOtp] = useState(String(location.state?.demoOtp || ''))
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => { document.title = 'Verify OTP | MessHunt' }, [])
  useEffect(() => {
    if (cooldown <= 0) return
    const t = setInterval(() => setCooldown((c) => (c <= 1 ? 0 : c - 1)), 1000)
    return () => clearInterval(t)
  }, [cooldown])

  const onVerify = async (e) => {
    e.preventDefault()
    if (loading) return
    setAlert({ type: '', message: '' })
    if (!email) return setAlert({ type: 'error', message: 'Email is missing. Please start from Forgot Password.' })
    const cleanOtp = otp.trim()
    if (!/^\d{6}$/.test(cleanOtp)) return setAlert({ type: 'error', message: 'Please enter a valid 6-digit OTP.' })

    setLoading(true)
    try {
      const res = await MHApi.request('/api/auth/verify-reset-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp: cleanOtp }),
      })
      setAlert({ type: 'success', message: res.message || 'OTP verified successfully.' })
      setTimeout(() => {
        navigate('/reset-password', { state: { email, resetToken: res.resetToken } })
      }, 500)
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'OTP verification failed.' })
    } finally {
      setLoading(false)
    }
  }

  const onResend = async () => {
    if (resending || cooldown > 0) return
    setAlert({ type: '', message: '' })
    if (!email) return setAlert({ type: 'error', message: 'Email is missing. Please start from Forgot Password.' })
    setResending(true)
    try {
      const res = await MHApi.request('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      })
      setAlert({ type: 'success', message: res.message || 'A new OTP has been generated.' })
      if (res.demoMode && res.demoOtp) setDemoOtp(String(res.demoOtp))
      setCooldown(60)
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Failed to resend OTP.' })
      if (err.status === 429 && err.data?.cooldownSeconds) setCooldown(Number(err.data.cooldownSeconds) || 60)
    } finally {
      setResending(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Verify OTP</h1>
        <p>Enter the 6-digit OTP generated for <strong>{email || 'your account'}</strong>.</p>
        <div id="verifyOtpAlert">
          {alert.message && <div className={`alert ${alert.type}`}>{alert.message}</div>}
        </div>
        {demoOtp && (
          <div className="alert success" style={{ marginTop: '10px' }}>
            <strong>Demo OTP – Development Mode</strong>
            <div style={{ fontSize: '1.3rem', letterSpacing: '2px', marginTop: '6px', fontWeight: 700 }}>{demoOtp}</div>
            <div style={{ fontSize: '.85rem', marginTop: '4px' }}>Use this OTP for demo verification only.</div>
          </div>
        )}
        <form onSubmit={onVerify} autoComplete="off">
          <label htmlFor="otp">6-Digit OTP</label>
          <input
            type="text"
            id="otp"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            placeholder="Enter OTP"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <div className="form-actions" style={{ display: 'grid', gap: '10px' }}>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading || !email}>
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>
            <button type="button" className="btn btn-light btn-block" onClick={onResend} disabled={resending || cooldown > 0 || !email}>
              {resending ? 'Resending...' : cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
        <p style={{ marginTop: '12px' }}><a className="inline-link" href="/forgot-password">Back to Forgot Password</a></p>
      </div>
    </main>
  )
}
