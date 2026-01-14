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
    try {
      // 1. Send Login Request
      // 'withCredentials: true' is CRITICAL for Flask-Login cookies! 🍪
      const res = await axios.post('http://localhost:5000/login', 
        { email, password }, 
        { withCredentials: true } 
      );

      if (res.data.status === 'success') {
        // 2. Save username locally for UI updates
        localStorage.setItem('username', res.data.user.username);
        
        // 3. Go to Dashboard
        navigate('/dashboard');
      }
    } catch (err) {
      // Handle Errors
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError("Server not responding!");
      }
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-5">
        <div className="card shadow p-4">
          <h3 className="text-center mb-4">🔐 Login</h3>
          
          {error && <div className="alert alert-danger">{error}</div>}
          
          <form onSubmit={handleLogin}>
            <div className="mb-3">
              <label>Email</label>
              <input type="email" className="form-control" 
                value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            
            <div className="mb-3">
              <label>Password</label>
              <input type="password" className="form-control" 
                value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            <button type="submit" className="btn btn-primary w-100">Login</button>
          </form>
          
          <div className="text-center mt-3">
             <small>New here? <Link to="/register">Create Account</Link></small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;