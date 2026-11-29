import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Sparkles, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/common/Alert';

export default function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { user, loading: authLoading, register } = useAuth();
  const navigate = useNavigate();

  // Redirect already-authenticated users away from the registration screen
  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const isPasswordValid = password.length >= 6;

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container">
      <div className="card auth-box" style={{ padding: '2rem' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'var(--secondary)',
            color: 'var(--secondary-text)',
            padding: '0.3rem 0.75rem',
            borderRadius: '999px',
            fontSize: '0.75rem',
            fontWeight: 700,
            marginBottom: '0.85rem',
          }}
        >
          <Sparkles size={14} />
          <span>Join NovaCart</span>
        </div>

        <h1 style={{ fontSize: '1.65rem', marginBottom: '0.35rem' }}>Create Account</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--muted)', marginBottom: '1.35rem' }}>
          Save your cart, track orders, and unlock personalized AI shopping recommendations.
        </p>

        <Alert message={error} />

        <form onSubmit={handleSubmit} aria-busy={submitting}>
          <div className="form-group">
            <label className="form-label" htmlFor="register-name">
              Full Name
            </label>
            <input
              id="register-name"
              className="input"
              type="text"
              autoComplete="name"
              placeholder="e.g. Aarav Sharma"
              required
              minLength={2}
              value={name}
              onChange={(e) => {
                if (error) setError('');
                setName(e.target.value);
              }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="register-email">
              Email Address
            </label>
            <input
              id="register-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => {
                if (error) setError('');
                setEmail(e.target.value);
              }}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '1.35rem' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.35rem',
              }}
            >
              <label className="form-label" htmlFor="register-password" style={{ marginBottom: 0 }}>
                Password
              </label>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                  color: isPasswordValid ? 'var(--tertiary-text)' : 'var(--muted)',
                }}
              >
                {isPasswordValid && <CheckCircle2 size={13} />}
                <span>{isPasswordValid ? '6+ chars met' : 'Min 6 characters'}</span>
              </span>
            </div>

            <div style={{ position: 'relative' }}>
              <input
                id="register-password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Create a strong password"
                required
                minLength={6}
                style={{ paddingRight: '4.25rem' }}
                value={password}
                onChange={(e) => {
                  if (error) setError('');
                  setPassword(e.target.value);
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '2.35rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--muted)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0.2rem',
                }}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.72rem 1.1rem' }}
            disabled={submitting}
          >
            <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
            {!submitting && <ArrowRight size={15} />}
          </button>
        </form>

        <p
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
            fontSize: '0.9rem',
            color: 'var(--muted)',
            textAlign: 'center',
          }}
        >
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--secondary-text)', fontWeight: 700 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}