import { useState } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Lock, Eye, EyeOff } from 'lucide-react';
import config from '../config';
import { useToast } from '../utils/toastContext';

function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await axios.post(`${config.API_URL}/reset-password`, { token, password });
      showToast(res.data.message, 'success');
      navigate('/login');
    } catch (err) {
      console.error('[ResetPassword] Reset failed:', err);
      setError(err.response?.data?.message || 'Password reset failed.');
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
                <Lock size={30} />
              </div>
              <h3 className="fw-bold">Reset Password</h3>
              <p className="small opacity-75">Choose a new password</p>
            </div>

            {!token ? (
              <div className="alert alert-danger small text-center">
                Reset token is missing.{' '}
                <Link to="/forgot-password" className="fw-bold">Request a new link</Link>
              </div>
            ) : (
              <>
                {error && <div className="alert alert-danger small text-center py-2">{error}</div>}
                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <label className="form-label small fw-bold text-uppercase opacity-75">New Password</label>
                    <div className="input-group input-group-lg">
                      <span className="input-group-text login-input-group-text px-3">
                        <Lock size={18} className="opacity-50" />
                      </span>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        className="form-control login-input ps-1"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        className="btn btn-outline-secondary border-0"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                  <div className="d-grid">
                    <button type="submit" className="btn btn-primary btn-lg fw-bold rounded-pill" disabled={submitting}>
                      {submitting ? 'Updating...' : 'Update Password'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
