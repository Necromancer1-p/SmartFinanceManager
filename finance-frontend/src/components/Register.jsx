import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/register', formData);
      
      if (res.data.status === 'success') {
        alert('Account Created! Please Login.');
        navigate('/'); // Redirect to Login Page
      }
    } catch (err) {
      if (err.response) {
        setError(err.response.data.message);
      } else {
        setError("Registration failed. Try again.");
      }
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-5">
        <div className="card shadow p-4">
          <h3 className="text-center mb-4">📝 Create Account</h3>
          
          {error && <div className="alert alert-danger">{error}</div>}
          
          <form onSubmit={handleRegister}>
            <div className="mb-3">
              <label>Username</label>
              <input type="text" name="username" className="form-control" 
                value={formData.username} onChange={handleChange} required />
            </div>

            <div className="mb-3">
              <label>Email</label>
              <input type="email" name="email" className="form-control" 
                value={formData.email} onChange={handleChange} required />
            </div>
            
            <div className="mb-3">
              <label>Password</label>
              <input type="password" name="password" className="form-control" 
                value={formData.password} onChange={handleChange} required />
            </div>

            <button type="submit" className="btn btn-success w-100">Sign Up</button>
          </form>

          <div className="text-center mt-3">
             <small>Already have an account? <Link to="/">Login here</Link></small>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;