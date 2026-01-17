import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(''); // Clear previous errors
    try {
      const res = await axios.post('http://localhost:5000/login', 
        { email, password }, 
        { withCredentials: true } 
      );

      if (res.data.status === 'success') {
        localStorage.setItem('username', res.data.user.username);
        navigate('/dashboard');
      }
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError("Server not responding!");
      }
    }
  };

  return (
    <>
      {/* 1. The Floating Emoji Background */}
      <div className="login-area">
          <ul className="login-circles">
              <li>🔒</li><li>🔑</li><li>🛡️</li><li>🔓</li><li>👤</li>
              <li>🔒</li><li>🔑</li><li>🛡️</li><li>✅</li><li>🔒</li>
          </ul>
      </div>

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div className="row justify-content-center align-items-center" style={{ minHeight: '80vh' }}> 
            <div className="col-md-5 col-lg-4">
                
                {/* 2. The Glass Card with Zoom Animation */}
                <div className="card login-card animate__animated animate__zoomIn">
                    <div className="card-body p-5">
                        
                        <div className="text-center mb-4">
                            <div className="display-3 mb-2">🔐</div>
                            <h3 className="fw-bold">Secure Login</h3>
                            <p className="small opacity-75">Access your financial vault</p>
                        </div>

                        {error && (
                            <div className="alert alert-danger text-center p-2 small animate__animated animate__shakeX">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleLogin}>
                            <div className="mb-4">
                                <label className="form-label small fw-bold text-uppercase opacity-75" style={{ letterSpacing: '1px' }}>
                                    Email
                                </label>
                                <div className="input-group input-group-lg">
                                    <span className="input-group-text login-input-group-text px-3">
                                        <i className="opacity-50">📧</i>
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
                                        <i className="opacity-50">🔑</i>
                                    </span>
                                    <input 
                                        type="password" 
                                        className="form-control login-input ps-1" 
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="d-grid mt-5">
                                <button type="submit" className="btn btn-primary btn-lg fw-bold btn-login py-3 rounded-pill">
                                    Unlock Dashboard 🚀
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