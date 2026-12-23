import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Mail, KeyRound } from 'lucide-react';
import config from '../config';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const res = await axios.post(`${config.API_URL}/forgot-password`, { email });
      setMessage(res.data.message);
    } catch (err) {
      console.error('[ForgotPassword] Request failed:', err);
      setError(err.response?.data?.message || 'Could not process request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ position: 'relative', zIndex: 1 }}>
      <div className="row justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
        <div className="col-md-5 col-lg-4">
          <div className="card login-card p-5 animate__animated animate__zoomIn">
            <div className="text-center mb-4">
              <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3" style={{ width: '64px', height: '64px' }}>
                <KeyRound size={30} />
              </div>
              <h3 className="fw-bold">Forgot Password</h3>
              <p className="small opacity-75">We will email you a reset link</p>
            </div>

            {error && <div className="alert alert-danger small text-center py-2">{error}</div>}
            {message && <div className="alert alert-success small text-center py-2">{message}</div>}

            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="form-label small fw-bold text-uppercase opacity-75">Email</label>
                <div className="input-group input-group-lg">
                  <span className="input-group-text login-input-group-text px-3">
                    <Mail size={18} className="opacity-50" />
                  </span>
                  <input
                    type="email"
                    className="form-control login-input ps-1"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="d-grid">
                <button type="submit" className="btn btn-primary btn-lg fw-bold rounded-pill" disabled={submitting}>
                  {submitting ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>
            </form>

            <div className="text-center mt-4 pt-3 border-top border-secondary border-opacity-10">
              <Link to="/login" className="text-primary fw-bold text-decoration-none small">
                Back to Login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
