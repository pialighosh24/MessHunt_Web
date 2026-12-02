import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MHApi } from '../services/api'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const email = String(location.state?.email || '').trim().toLowerCase()
  const resetToken = String(location.state?.resetToken || '').trim()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [alert, setAlert] = useState({ type: '', message: '' })
  const [success, setSuccess] = useState(false)

  useEffect(() => { document.title = 'Reset Password | MessHunt' }, [])

  const canReset = Boolean(email && resetToken)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (loading || success) return
    setAlert({ type: '', message: '' })
    if (!canReset) {
      setAlert({ type: 'error', message: 'Reset authorization is missing. Please verify OTP again.' })
      return
    }
    if (!newPassword || !confirmPassword) {
      setAlert({ type: 'error', message: 'New password and confirm password are required.' })
      return
    }
    if (newPassword.length < 6) {
      setAlert({ type: 'error', message: 'Password must be at least 6 characters long.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setAlert({ type: 'error', message: 'Passwords do not match.' })
      return
    }

    setLoading(true)
    try {
      const res = await MHApi.request('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, resetToken, newPassword, confirmPassword }),
      })
      setSuccess(true)
      setAlert({ type: 'success', message: res.message || 'Password reset successful.' })
    } catch (err) {
      setAlert({ type: 'error', message: err.message || 'Failed to reset password. Please try again.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>Reset New Password</h1>
        <p>{success ? 'Your password has been updated securely.' : `Create a new password for ${email || 'your account'}.`}</p>
        <div id="resetAlert">
          {alert.message && <div className={`alert ${alert.type}`}>{alert.message}</div>}
        </div>

        {!canReset && !success && (
          <div style={{ marginTop: '12px' }}>
            <p className="muted">This page requires successful OTP verification.</p>
            <a className="btn btn-primary btn-block" href="/forgot-password">Go to Forgot Password</a>
          </div>
        )}

        {canReset && !success && (
          <form onSubmit={onSubmit} autoComplete="off">
            <label htmlFor="newPassword">New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showNew ? 'text' : 'password'}
                id="newPassword"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                style={{ paddingRight: '70px' }}
              />
              <button type="button" className="btn btn-light" onClick={() => setShowNew(v => !v)} style={{ position: 'absolute', right: '6px', top: '6px', padding: '6px 10px', fontSize: '.8rem' }}>
                {showNew ? 'Hide' : 'Show'}
              </button>
            </div>

            <label htmlFor="confirmNewPassword">Confirm New Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showConfirm ? 'text' : 'password'}
                id="confirmNewPassword"
                required
                minLength={6}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                style={{ paddingRight: '70px' }}
              />
              <button type="button" className="btn btn-light" onClick={() => setShowConfirm(v => !v)} style={{ position: 'absolute', right: '6px', top: '6px', padding: '6px 10px', fontSize: '.8rem' }}>
                {showConfirm ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
                {loading ? 'Resetting Password...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}

        {success && (
          <div style={{ marginTop: '14px', display: 'grid', gap: '10px' }}>
            <div className="alert success">Password reset successful. Please log in with your new password.</div>
            <button className="btn btn-primary btn-block" onClick={() => navigate('/login', { replace: true })}>Go to Login</button>
          </div>
        )}

        {!success && <p style={{ marginTop: '12px' }}><a className="inline-link" href="/login">Back to Login</a></p>}
      </div>
    </main>
  )
}
