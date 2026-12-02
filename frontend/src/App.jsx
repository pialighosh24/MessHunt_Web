import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import AuthNavbar from './components/AuthNavbar'
import Footer from './components/Footer'
import LoginModal from './components/LoginModal'
import HomePage from './pages/HomePage'
import DetailsPage from './pages/DetailsPage'
import DemoPage from './pages/DemoPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import VerifyResetOtpPage from './pages/VerifyResetOtpPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import StudentDashboard from './pages/StudentDashboard'
import OwnerDashboard from './pages/OwnerDashboard'
import AdminDashboard from './pages/AdminDashboard'
import { MHApi } from './services/api'

const LEGACY_HTML_ROUTES = {
  '/index.html': '/',
  '/details.html': '/details',
  '/demo.html': '/demo',
  '/login.html': '/login',
  '/register.html': '/register',
  '/forgot-password.html': '/forgot-password',
  '/verify-reset-otp.html': '/verify-reset-otp',
  '/reset-password.html': '/reset-password',
  '/student-dashboard.html': '/student-dashboard',
  '/owner-dashboard.html': '/owner-dashboard',
  '/admin-dashboard.html': '/admin-dashboard',
}


function LegacyRedirect({ to }) {
  const location = useLocation()
  return <Navigate to={`${to}${location.search}${location.hash}`} replace />
}
function FallbackRoute() {
  const location = useLocation()
  const pathname = location.pathname.toLowerCase()
  const legacyTarget = LEGACY_HTML_ROUTES[pathname]
  if (legacyTarget) {
    return <Navigate to={`${legacyTarget}${location.search}${location.hash}`} replace />
  }
  return <Navigate to="/" replace />
}

function RoleGuard({ roles, children }) {
  const location = useLocation()
  let user = null
  try { user = MHApi.getUser() } catch { user = null }
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (roles && !roles.includes(user.role)) {
    const dest = user.role === 'admin' ? '/admin-dashboard' : user.role === 'owner' ? '/owner-dashboard' : '/student-dashboard'
    return <Navigate to={dest} replace />
  }
  return children
}

function HomeLayout() {
  return (
    <>
      <Navbar
        brandHref="/"
        navLinks={[
          { href: '#search-section', label: 'Search' },
          { href: '#explore', label: 'Listings' },
          { href: '#how', label: 'How It Works' },
        ]}
      />
      <HomePage />
      <Footer />
    </>
  )
}

function DetailsLayout() {
  return (
    <>
      <Navbar
        brandHref="/"
        navLinks={[
          { href: '/', label: 'Home' },
          { href: '/#explore', label: 'Explore' },
        ]}
      />
      <DetailsPage />
      <footer className="footer">
        <div className="footer-top">
          <div className="footer-brand">
            <img src="/assets/logo.svg" alt="MessHunt" onError={(e) => { e.currentTarget.style.display = 'none' }} />
            <span className="brand-name">Mess<span>Hunt</span></span>
          </div>
          <p>Find Your Perfect Mess</p>
        </div>
        <div className="footer-bottom">© 2026 MessHunt • Contact: <a className="inline-link" href="mailto:studentmesshunt@gmail.com">studentmesshunt@gmail.com</a></div>
      </footer>
    </>
  )
}

function DemoLayout() {
  return (
    <>
      <Navbar
        brandHref="/"
        navLinks={[
          { href: '/', label: 'Home' },
          { href: '/#explore', label: 'Real Listings' },
        ]}
      />
      <DemoPage />
      <Footer />
    </>
  )
}

function DashboardLayout({ navLinks, children }) {
  return (
    <>
      <Navbar brandHref="/" navLinks={navLinks} />
      {children}
    </>
  )
}

function LoginLayout() {
  return (
    <>
      <AuthNavbar rightLink="/register" rightLabel="Register" />
      <LoginPage />
    </>
  )
}

function RegisterLayout() {
  return (
    <>
      <AuthNavbar rightLink="/login" rightLabel="Login" />
      <RegisterPage />
    </>
  )
}

function ForgotPasswordLayout() {
  return (
    <>
      <AuthNavbar rightLink="/login" rightLabel="Login" />
      <ForgotPasswordPage />
    </>
  )
}

function VerifyResetOtpLayout() {
  return (
    <>
      <AuthNavbar rightLink="/login" rightLabel="Login" />
      <VerifyResetOtpPage />
    </>
  )
}

function ResetPasswordLayout() {
  return (
    <>
      <AuthNavbar rightLink="/login" rightLabel="Login" />
      <ResetPasswordPage />
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <LoginModal />
      <Routes>
        <Route path="/" element={<HomeLayout />} />
        <Route path="/index.html" element={<Navigate to="/" replace />} />

        <Route path="/details" element={<DetailsLayout />} />
        <Route path="/details.html" element={<LegacyRedirect to="/details" />} />

        <Route path="/demo" element={<DemoLayout />} />
        <Route path="/demo.html" element={<Navigate to="/demo" replace />} />

        <Route path="/login" element={<LoginLayout />} />
        <Route path="/login.html" element={<LegacyRedirect to="/login" />} />

        <Route path="/register" element={<RegisterLayout />} />
        <Route path="/register.html" element={<Navigate to="/register" replace />} />

        <Route path="/forgot-password" element={<ForgotPasswordLayout />} />
        <Route path="/forgot-password.html" element={<Navigate to="/forgot-password" replace />} />

        <Route path="/verify-reset-otp" element={<VerifyResetOtpLayout />} />
        <Route path="/verify-reset-otp.html" element={<Navigate to="/verify-reset-otp" replace />} />

        <Route path="/reset-password" element={<ResetPasswordLayout />} />
        <Route path="/reset-password.html" element={<Navigate to="/reset-password" replace />} />

        <Route path="/student-dashboard" element={<RoleGuard roles={['student']}><DashboardLayout navLinks={[{ href: '/', label: 'Home' }, { href: '/#explore', label: 'Explore' }]}><StudentDashboard /></DashboardLayout></RoleGuard>} />
        <Route path="/student-dashboard.html" element={<Navigate to="/student-dashboard" replace />} />

        <Route path="/owner-dashboard" element={<RoleGuard roles={['owner']}><DashboardLayout navLinks={[{ href: '/', label: 'Home' }]}><OwnerDashboard /></DashboardLayout></RoleGuard>} />
        <Route path="/owner-dashboard.html" element={<Navigate to="/owner-dashboard" replace />} />

        <Route path="/admin-dashboard" element={<RoleGuard roles={['admin']}><DashboardLayout navLinks={[{ href: '/', label: 'Home' }]}><AdminDashboard /></DashboardLayout></RoleGuard>} />
        <Route path="/admin-dashboard.html" element={<Navigate to="/admin-dashboard" replace />} />

        <Route path="*" element={<FallbackRoute />} />
      </Routes>
    </BrowserRouter>
  )
}
