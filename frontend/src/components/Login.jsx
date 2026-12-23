import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, Mail, Lock } from 'lucide-react';
import config from '../config'; // ✅ Import Config

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendInfo, setResendInfo] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNeedsVerification(false);
    setResendInfo('');
    try {
      // ✅ Use config.API_URL
      const res = await axios.post(`${config.API_URL}/login`, 
        { email, password },  
      );

      if (res.data.status === 'success') {
        localStorage.setItem('username', res.data.user.username);
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('[Login] Login failed:', err);
      if (err.response) {
        setError(err.response.data.message);
        setNeedsVerification(Boolean(err.response.data.needs_verification));
      } else {
        setError("Server not responding!");
      }
    }
  };

  const handleResendVerification = async () => {
    setResendInfo('');
    try {
      const res = await axios.post(`${config.API_URL}/resend-verification`, { email });
      setResendInfo(res.data.message);
    } catch (err) {
      setResendInfo(err.response?.data?.message || "Could not resend verification email.");
    }
  };

  return (
    <>
      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div className="row justify-content-center align-items-center" style={{ minHeight: '80vh' }}> 
            <div className="col-md-5 col-lg-4">
                <div className="card login-card animate__animated animate__zoomIn">
                    <div className="card-body p-5">
                        <div className="text-center mb-4">
                            <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3" style={{ width: '64px', height: '64px' }}>
                              <ShieldCheck size={32} />
                            </div>
                            <h3 className="fw-bold">Secure Login</h3>
                            <p className="small opacity-75">Access your financial vault</p>
                        </div>

                        {error && (
                            <div className="alert alert-danger text-center p-2 small animate__animated animate__shakeX">
                                {error}
                                {needsVerification && (
                                    <div className="mt-2">
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-outline-danger fw-bold"
                                            onClick={handleResendVerification}
                                        >
                                            Resend Verification Email
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                        {resendInfo && (
                            <div className="alert alert-info text-center p-2 small">{resendInfo}</div>
                        )}

                        <form onSubmit={handleLogin}>
                            <div className="mb-4">
                                <label className="form-label small fw-bold text-uppercase opacity-75" style={{ letterSpacing: '1px' }}>
                                    Email
                                </label>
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

                            <div className="mb-4">
                                <label className="form-label small fw-bold text-uppercase opacity-75" style={{ letterSpacing: '1px' }}>
                                    Password
                                </label>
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

                            <div className="text-end mb-2">
                                <Link to="/forgot-password" className="small text-primary text-decoration-none fw-semibold">
                                    Forgot password?
                                </Link>
                            </div>

                            <div className="d-grid mt-4">
                                <button type="submit" className="btn btn-primary btn-lg fw-bold btn-login py-3 rounded-pill">
                                    Unlock Dashboard
                                </button>
                            </div>
                        </form>

                        <div className="text-center mt-4 pt-3 border-top border-secondary border-opacity-10">
                            <small className="opacity-75">New here? 
                                <Link to="/register" className="text-primary fw-bold text-decoration-none ms-1">
                                    Create Account
                                </Link>
                            </small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </>
  );
}

export default Login;