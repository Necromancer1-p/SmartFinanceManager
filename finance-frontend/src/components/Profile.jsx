import { useState, useEffect } from 'react';
import axios from 'axios';

function Profile() {
  const [user, setUser] = useState({ username: '', email: '', image_file: '' });
  const [stats, setStats] = useState({});
  const [file, setFile] = useState(null);
  const [password, setPassword] = useState('');
  
  // Fetch Profile Data
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get('http://localhost:5000/profile', { withCredentials: true });
        setUser(res.data);
        setStats(res.data.stats);
      } catch (err) {
        console.error(err);
      }
    };
    fetchProfile();
  }, []);

  // Handle Form Submit (File Upload + Text)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // We must use FormData for file uploads!
    const formData = new FormData();
    formData.append('username', user.username);
    formData.append('email', user.email);
    if (password) formData.append('password', password);
    if (file) formData.append('profile_pic', file);

    try {
      const res = await axios.post('http://localhost:5000/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        withCredentials: true
      });
      alert(res.data.message);
      // Refresh image preview
      if(file) {
        window.location.reload(); 
      }
    } catch (err) {
      alert("Error updating profile.");
    }
  };

  return (
    <div className="row">
      {/* Left Side: Profile Card */}
      <div className="col-md-4 mb-4">
        <div className="card shadow text-center p-4">
          <img src={user.image_file.startsWith('http') ? user.image_file : `http://localhost:5000${user.image_file}`} 
               alt="Profile" className="rounded-circle mb-3 mx-auto d-block" 
               style={{ width: '150px', height: '150px', objectFit: 'cover', border: '3px solid #eee' }} />
          <h4>{user.username}</h4>
          <p className="text-muted">{user.email}</p>
          <hr />
          <div className="d-flex justify-content-between px-3">
             <span>Total Transactions:</span> <strong>{stats.total_tx}</strong>
          </div>
          <div className="d-flex justify-content-between px-3">
             <span>Current Balance:</span> <strong>₹{stats.balance}</strong>
          </div>
        </div>
      </div>

      {/* Right Side: Edit Form */}
      <div className="col-md-8">
        <div className="card shadow p-4">
          <h4>⚙️ Account Settings</h4>
          <form onSubmit={handleSubmit} encType="multipart/form-data">
            <div className="mb-3">
              <label>Update Username</label>
              <input type="text" className="form-control" value={user.username} 
                 onChange={(e) => setUser({...user, username: e.target.value})} required />
            </div>
            
            <div className="mb-3">
              <label>Update Email</label>
              <input type="email" className="form-control" value={user.email} 
                 onChange={(e) => setUser({...user, email: e.target.value})} required />
            </div>

            <div className="mb-3">
              <label>New Password (leave blank to keep current)</label>
              <input type="password" className="form-control" value={password} 
                 onChange={(e) => setPassword(e.target.value)} />
            </div>

            <div className="mb-3">
              <label>Profile Picture</label>
              <input type="file" className="form-control" onChange={(e) => setFile(e.target.files[0])} />
            </div>

            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Profile;