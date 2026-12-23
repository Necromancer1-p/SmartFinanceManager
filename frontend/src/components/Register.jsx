import { useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Sparkles, User, Mail, Lock } from 'lucide-react';
import config from '../config'; // ✅ Import Config

function getPasswordStrength(password) {
  if (!password) return { label: '', color: '', percent: 0 };
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { label: 'Weak', color: 'danger', percent: 25 };
  if (score === 2) return { label: 'Fair', color: 'warning', percent: 50 };
  if (score === 3) return { label: 'Good', color: 'info', percent: 75 };
  return { label: 'Strong', color: 'success', percent: 100 };
}

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const strength = getPasswordStrength(formData.password);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      // ✅ Use config.API_URL
      const res = await axios.post(`${config.API_URL}/register`, formData);
      if (res.data.status === 'success') {
        setSuccess(res.data.message);
      }
    } catch (err) {
      console.error('[Register] Registration failed:', err);
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError("Registration failed. Try again.");
      }
    }
  };

  return (
    <>
      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div className="row justify-content-center align-items-center" style={{ minHeight: '85vh' }}>
          <div className="col-md-5 col-lg-4">
            <div className="card login-card animate__animated animate__zoomIn">
              <div className="card-body p-5">
                
                <div className="text-center mb-4">
                    <div className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary bg-opacity-10 text-primary mb-3" style={{ width: '64px', height: '64px' }}>
                      <Sparkles size={32} />
                    </div>
                    <h3 className="fw-bold">Get Started</h3>
                    <p className="small opacity-75">Join the smart finance revolution</p>
                </div>
                
                {error && <div className="alert alert-danger text-center p-2 small">{error}</div>}
                {success && (
                  <div className="alert alert-success text-center p-3 small">
                    {success}
                    <div className="mt-2">
                      <Link to="/login" className="fw-bold text-success">Go to Login</Link>
                    </div>
                  </div>
                )}
                
                <form onSubmit={handleRegister}>
                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase opacity-75">Username</label>
                    <div className="input-group input-group-lg">
                        <span className="input-group-text login-input-group-text px-3"><User size={18} className="opacity-50" /></span>
                        <input type="text" name="username" className="form-control login-input ps-1" 
                            placeholder="Pick a username" value={formData.username} onChange={handleChange} required />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label small fw-bold text-uppercase opacity-75">Email</label>
                    <div className="input-group input-group-lg">
                        <span className="input-group-text login-input-group-text px-3"><Mail size={18} className="opacity-50" /></span>
                        <input type="email" name="email" className="form-control login-input ps-1" 
                            placeholder="name@example.com" value={formData.email} onChange={handleChange} required />
                    </div>
                  </div>
                  
                  <div className="mb-4">
                    <label className="form-label small fw-bold text-uppercase opacity-75">Password</label>
                    <div className="input-group input-group-lg">
                        <span className="input-group-text login-input-group-text px-3"><Lock size={18} className="opacity-50" /></span>
                        <input type={showPassword ? 'text' : 'password'} name="password" className="form-control login-input ps-1" 
                            placeholder="Create a strong password" value={formData.password} onChange={handleChange} required />
                        <button
                            type="button"
                            className="btn btn-outline-secondary border-0"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                    {formData.password && (
                      <div className="mt-2">
                        <div className="progress" style={{ height: '5px' }}>
                          <div className={`progress-bar bg-${strength.color}`} style={{ width: `${strength.percent}%` }} />
                        </div>
                        <small className={`text-${strength.color} fw-semibold`}>
                          Password strength: {strength.label}
                        </small>
                      </div>
                    )}
                  </div>

                  <div className="d-grid mt-5">
                    <button type="submit" className="btn btn-primary btn-lg fw-bold btn-login py-3 rounded-pill">
                        Create Account
                    </button>
                  </div>
                </form>

                <div className="text-center mt-4 pt-3 border-top border-secondary border-opacity-10">
                   <small className="opacity-75">Already have an account? 
                      <Link to="/login" className="text-primary fw-bold text-decoration-none ms-1">Login Here</Link>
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

export default Register;