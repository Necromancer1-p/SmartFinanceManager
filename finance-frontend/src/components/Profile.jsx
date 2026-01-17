import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import Cropper from 'react-easy-crop'; // Import the library

function Profile() {
  const [user, setUser] = useState({ username: '', email: '', image_file: '' });
  const [stats, setStats] = useState({ total_tx: 0, balance: 0, total_income: 0, total_expense: 0 });
  const [file, setFile] = useState(null); // The actual file to upload
  const [password, setPassword] = useState('');
  
  // --- CROPPING STATE ---
  const [imageSrc, setImageSrc] = useState(null); // The raw image user selected
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null); // To show the cropped result immediately

  // Fetch Data
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axios.get('http://localhost:5000/profile', { withCredentials: true });
        setUser(res.data);
        setStats(res.data.stats || { total_tx: 0, balance: 0, total_income: 0, total_expense: 0 });
      } catch (err) {
        console.error("Error fetching profile:", err);
      }
    };
    fetchProfile();
  }, []);

  // 1. When user selects a file, read it but DON'T set it yet. Open Cropper.
  const onFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result);
        setIsCropping(true); // Open Modal
      });
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  // 2. Helper to create the cropped image file (Canvas Logic)
  const createCroppedImage = async () => {
    try {
      const image = new Image();
      image.src = imageSrc;
      await new Promise((resolve) => { image.onload = resolve; });

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      canvas.width = croppedAreaPixels.width;
      canvas.height = croppedAreaPixels.height;

      ctx.drawImage(
        image,
        croppedAreaPixels.x,
        croppedAreaPixels.y,
        croppedAreaPixels.width,
        croppedAreaPixels.height,
        0,
        0,
        croppedAreaPixels.width,
        croppedAreaPixels.height
      );

      // Convert canvas to Blob (File)
      canvas.toBlob((blob) => {
        const newFile = new File([blob], "profile_cropped.jpg", { type: "image/jpeg" });
        setFile(newFile); // Set this as the file to upload
        setPreviewUrl(URL.createObjectURL(newFile)); // Show preview immediately
        setIsCropping(false); // Close Modal
        setImageSrc(null); // Cleanup
      }, 'image/jpeg');

    } catch (e) {
      console.error(e);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      // Optional: reload to ensure backend is synced, or just keep the preview
      // window.location.reload(); 
    } catch (err) {
      alert("Error updating profile.");
    }
  };

  const getImageUrl = () => {
    if (previewUrl) return previewUrl; // Show the new crop if available!
    if (!user.image_file) return "https://ui-avatars.com/api/?name=User&background=ced4da&color=fff";
    if (user.image_file === 'default.jpg') {
      return `https://ui-avatars.com/api/?name=${user.username || 'User'}&background=0D6EFD&color=fff&size=150&font-size=0.4`;
    }
    return user.image_file.startsWith('http') ? user.image_file : `http://localhost:5000/static/profile_pics/${user.image_file}`;
  };

  return (
    <>
      {/* --- CROPPER MODAL (Custom Overlay) --- */}
      {isCropping && (
        <div style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
            zIndex: 9999, background: 'rgba(0,0,0,0.85)', 
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
        }}>
            <div style={{ position: 'relative', width: '90%', height: '60%', background: '#333', borderRadius: '15px', overflow: 'hidden' }}>
                <Cropper
                    image={imageSrc}
                    crop={crop}
                    zoom={zoom}
                    aspect={1} // Force 1:1 Square
                    onCropChange={setCrop}
                    onCropComplete={onCropComplete}
                    onZoomChange={setZoom}
                    cropShape="round" // Show circle guide
                    showGrid={false}
                />
            </div>
            
            <div className="mt-4 w-75">
                <label className="text-white fw-bold mb-2">Zoom</label>
                <input 
                    type="range" 
                    value={zoom} 
                    min={1} max={3} step={0.1} 
                    aria-labelledby="Zoom" 
                    onChange={(e) => setZoom(e.target.value)} 
                    className="form-range" 
                />
            </div>

            <div className="mt-4 d-flex gap-3">
                <button className="btn btn-light rounded-pill px-4 fw-bold" onClick={() => setIsCropping(false)}>Cancel</button>
                <button className="btn btn-primary rounded-pill px-4 fw-bold" onClick={createCroppedImage}>✅ Done</button>
            </div>
        </div>
      )}

      {/* Background Animation */}
      <div className="profile-area">
          <ul className="profile-icons">
              <li>👤</li><li>🔒</li><li>🛡️</li><li>🔑</li><li>⚙️</li>
              <li>👛</li><li>📊</li><li>✏️</li><li>⭐</li><li>💰</li>
          </ul>
      </div>

      <div className="container mt-4 position-relative" style={{ zIndex: 1 }}>
        <div className="animate__animated animate__fadeInDown">
            <h2 className="mb-4 text-white fw-bold" style={{ textShadow: '0px 2px 4px rgba(0,0,0,0.2)' }}>
                My Account 👤
            </h2>
        </div>

        {/* Stats Row */}
        <div className="row mb-4 animate__animated animate__fadeInUp">
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <h1 className="display-5 text-primary">📝</h1>
                        <h5 className="card-title text-muted">Transactions</h5>
                        <h3 className="fw-bold">{stats.total_tx}</h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <h1 className="display-5 text-warning">💰</h1>
                        <h5 className="card-title text-muted">Net Balance</h5>
                        <h3 className={`fw-bold ${stats.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                            ₹ {stats.balance}
                        </h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <h1 className="display-5 text-success">📈</h1>
                        <h5 className="card-title text-muted">Total Income</h5>
                        <h3 className="fw-bold text-success">₹ {stats.total_income}</h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <h1 className="display-5 text-danger">📉</h1>
                        <h5 className="card-title text-muted">Total Spent</h5>
                        <h3 className="fw-bold text-danger">₹ {stats.total_expense}</h3>
                    </div>
                </div>
            </div>
        </div>

        {/* Main Profile Section */}
        <div className="row animate__animated animate__fadeInUp animate__delay-1s">
            
            <div className="col-md-4 mb-4">
                <div className="card profile-card shadow-lg h-100">
                    <div className="card-body text-center p-5 d-flex flex-column justify-content-center align-items-center">
                        <div className="position-relative mb-4">
                            <img 
                                src={getImageUrl()} 
                                className="rounded-circle shadow-lg border border-4 border-white" 
                                style={{ width: '150px', height: '150px', objectFit: 'cover', aspectRatio: '1/1' }} 
                                alt="Profile Pic" 
                            />
                            <span className="position-absolute bottom-0 end-0 bg-success border border-white rounded-circle p-2"></span>
                        </div>
                        <h3 className="fw-bold mb-1">{user.username || 'Loading...'}</h3>
                        <p className="text-muted mb-3">{user.email || '...'}</p>
                        <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill px-3 py-2 border border-primary">
                            🚀 Premium Member
                        </span>
                    </div>
                </div>
            </div>

            <div className="col-md-8">
                <div className="card profile-card shadow-lg">
                    <div className="card-header bg-transparent border-0 pt-4 px-4 d-flex justify-content-between align-items-center">
                        <h4 className="fw-bold mb-0">⚙️ Edit Profile</h4>
                        <span className="text-muted small">Update your personal details</span>
                    </div>
                    <div className="card-body p-4">
                        <form onSubmit={handleSubmit} encType="multipart/form-data">
                            
                            <h6 className="text-uppercase text-muted fw-bold mb-3 small">Personal Information</h6>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-bold">Username</label>
                                    <div className="input-group">
                                        <span className="input-group-text profile-input-group-text"><i className="text-primary">👤</i></span>
                                        <input type="text" className="form-control profile-form-control" 
                                            value={user.username} 
                                            onChange={(e) => setUser({...user, username: e.target.value})} required />
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-bold">Email Address</label>
                                    <div className="input-group">
                                        <span className="input-group-text profile-input-group-text"><i className="text-primary">📧</i></span>
                                        <input type="email" className="form-control profile-form-control" 
                                            value={user.email} 
                                            onChange={(e) => setUser({...user, email: e.target.value})} required />
                                    </div>
                                </div>
                            </div>

                            <div className="mt-4">
                                <label className="form-label small fw-bold">Profile Picture</label>
                                <div className="input-group">
                                    <input 
                                        type="file" 
                                        className="form-control profile-form-control" 
                                        id="profileUpload"
                                        accept="image/*"
                                        onChange={onFileChange} /* Changed to custom handler */
                                    />
                                    <label className="input-group-text profile-input-group-text" htmlFor="profileUpload">
                                        Edit & Upload ✂️
                                    </label>
                                </div>
                            </div>

                            <div className="mt-4 p-3 rounded-3 border border-warning border-opacity-25" style={{ background: 'rgba(255, 193, 7, 0.05)' }}>
                                <div className="d-flex align-items-center mb-3">
                                    <span className="fs-4 me-2">🔒</span>
                                    <h6 className="text-uppercase text-warning fw-bold mb-0 small">Security Zone</h6>
                                </div>
                                <label className="form-label small fw-bold">Change Password</label>
                                <div className="input-group">
                                    <span className="input-group-text bg-white border-warning"><i className="text-warning">🔑</i></span>
                                    <input type="password" className="form-control profile-form-control" 
                                        placeholder="Leave blank to keep current password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="d-grid gap-2 mt-4 d-md-flex justify-content-md-end">
                                <Link to="/dashboard" className="btn btn-light border">Cancel</Link>
                                <button type="submit" className="btn btn-primary px-4 shadow-sm">
                                    💾 Save Changes
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </>
  );
}

export default Profile;