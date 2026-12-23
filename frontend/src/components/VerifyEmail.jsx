import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import axios from 'axios';
import config from '../config';

function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Verification token is missing.'
  );
  const [resendEmail, setResendEmail] = useState('');
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    if (!token) return;

    const verify = async () => {
      try {
        const res = await axios.post(`${config.API_URL}/verify-email`, { token });
        setStatus('success');
        setMessage(res.data.message);
      } catch (err) {
        console.error('[VerifyEmail] Verification failed:', err);
        setStatus('error');
        setMessage(err.response?.data?.message || 'Verification failed. Please try again.');
      }
    };

    verify();
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    setResendMessage('');
    try {
      const res = await axios.post(`${config.API_URL}/resend-verification`, { email: resendEmail });
      setResendMessage(res.data.message);
    } catch (err) {
      setResendMessage(err.response?.data?.message || 'Could not resend verification email.');
    }
  };

  return (
    <div className="container" style={{ position: 'relative', zIndex: 1 }}>
      <div className="row justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
        <div className="col-md-6 col-lg-5">
          <div className="card login-card p-5 text-center animate__animated animate__zoomIn">
            {status === 'loading' && (
              <>
                <div className="spinner-border text-primary mx-auto mb-3" role="status" />
                <h4 className="fw-bold">{message}</h4>
              </>
            )}

            {status === 'success' && (
              <>
                <div className="display-3 mb-3">✅</div>
                <h3 className="fw-bold mb-2">Email Verified!</h3>
                <p className="opacity-75 mb-4">{message}</p>
                <Link to="/login" className="btn btn-primary btn-lg rounded-pill fw-bold px-4">
                  Go to Login 🚀
                </Link>
              </>
            )}

            {status === 'error' && (
              <>
                <div className="display-3 mb-3">❌</div>
                <h3 className="fw-bold mb-2">Verification Failed</h3>
                <p className="text-danger mb-4">{message}</p>

                <form onSubmit={handleResend} className="text-start">
                  <label className="form-label small fw-bold opacity-75">Need a new link?</label>
                  <div className="input-group mb-2">
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Enter your email"
                      value={resendEmail}
                      onChange={(e) => setResendEmail(e.target.value)}
                      required
                    />
                    <button type="submit" className="btn btn-outline-primary fw-bold">
                      Resend
                    </button>
                  </div>
                </form>

                {resendMessage && (
                  <div className="alert alert-info small mt-3 mb-0">{resendMessage}</div>
                )}

                <div className="mt-4">
                  <Link to="/login" className="text-primary fw-bold text-decoration-none">
                    Back to Login
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VerifyEmail;
