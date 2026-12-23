import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';
import { Modal, Button } from 'react-bootstrap';
import { Trash2, User, Receipt, Wallet, TrendingUp, TrendingDown, Settings, Mail, Scissors, Lock, KeyRound, Save, Check } from 'lucide-react';
import Cropper from 'react-easy-crop'; 
import config from '../config'; // ✅ Import Config
import { formatINR } from '../utils/formatters';
import { useToast } from '../utils/toastContext';

function Profile() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [user, setUser] = useState({ username: '', email: '', image_file: '' });
  const [stats, setStats] = useState({ total_tx: 0, balance: 0, total_income: 0, total_expense: 0 });
  const [file, setFile] = useState(null); 
  const [password, setPassword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  
  // --- CROPPING STATE ---
  const [imageSrc, setImageSrc] = useState(null); 
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isCropping, setIsCropping] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null); 

  // Fetch Data
  useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await axios.get(`${config.API_URL}/profile`);
                setUser(res.data);
                setStats(res.data.stats || { total_tx: 0, balance: 0, total_income: 0, total_expense: 0 });
            } catch (err) {
                console.error("Error fetching profile:", err);
            }
        };
        fetchProfile();
    },  []);

  const onFileChange = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        setImageSrc(reader.result);
        setIsCropping(true); 
      });
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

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

      canvas.toBlob((blob) => {
        const newFile = new File([blob], "profile_cropped.jpg", { type: "image/jpeg" });
        setFile(newFile); 
        setPreviewUrl(URL.createObjectURL(newFile)); 
        setIsCropping(false); 
        setImageSrc(null); 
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
      // ✅ Use config.API_URL
      const res = await axios.post(`${config.API_URL}/profile`, formData, {
        headers: { 
            'Content-Type': 'multipart/form-data'
        }
      });
      showToast(res.data.message, 'success');
    } catch (err) {
      console.error('[Profile] Failed to update profile:', err);
      showToast(err.response?.data?.message || "Error updating profile.", 'danger');
    }
  };

  const getImageUrl = () => {
    if (previewUrl) return previewUrl; 
    if (!user.image_file) return "https://ui-avatars.com/api/?name=User&background=ced4da&color=fff";
    if (user.image_file === 'default.jpg') {
      return `https://ui-avatars.com/api/?name=${user.username || 'User'}&background=0D6EFD&color=fff&size=150&font-size=0.4`;
    }
    // ✅ Fix: Use config.API_URL for images too
    return user.image_file.startsWith('http') ? user.image_file : `${config.API_URL}/static/profile_pics/${user.image_file}`;
  };

  return (
    <>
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
                    aspect={1} 
                    onCropChange={setCrop}
                    onCropComplete={onCropComplete}
                    onZoomChange={setZoom}
                    cropShape="round" 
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
                <button className="btn btn-primary rounded-pill px-4 fw-bold d-inline-flex align-items-center gap-2" onClick={createCroppedImage}>
                  <Check size={16} /> Done
                </button>
            </div>
        </div>
      )}

      <div className="container mt-4 position-relative" style={{ zIndex: 1 }}>
        <div className="animate__animated animate__fadeInDown">
            <h2 className="mb-4 fw-bold d-inline-flex align-items-center gap-2">
                <User size={28} className="text-primary" /> My Account
            </h2>
        </div>

        <div className="row mb-4 animate__animated animate__fadeInUp">
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <div className="text-primary mb-2"><Receipt size={34} /></div>
                        <h5 className="card-title text-muted">Transactions</h5>
                        <h3 className="fw-bold tabular-nums">{stats.total_tx}</h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <div className="text-warning mb-2"><Wallet size={34} /></div>
                        <h5 className="card-title text-muted">Net Balance</h5>
                        <h3 className={`fw-bold tabular-nums ${stats.balance >= 0 ? 'text-success' : 'text-danger'}`}>
                            {formatINR(stats.balance)}
                        </h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <div className="text-success mb-2"><TrendingUp size={34} /></div>
                        <h5 className="card-title text-muted">Total Income</h5>
                        <h3 className="fw-bold text-success tabular-nums">{formatINR(stats.total_income)}</h3>
                    </div>
                </div>
            </div>
            <div className="col-md-3 col-6 mb-3">
                <div className="card profile-card shadow-sm h-100">
                    <div className="card-body text-center">
                        <div className="text-danger mb-2"><TrendingDown size={34} /></div>
                        <h5 className="card-title text-muted">Total Spent</h5>
                        <h3 className="fw-bold text-danger tabular-nums">{formatINR(stats.total_expense)}</h3>
                    </div>
                </div>
            </div>
        </div>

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
                    </div>
                </div>
            </div>

            <div className="col-md-8">
                <div className="card profile-card shadow-lg">
                    <div className="card-header bg-transparent border-0 pt-4 px-4 d-flex justify-content-between align-items-center">
                        <h4 className="fw-bold mb-0 d-inline-flex align-items-center gap-2"><Settings size={20} /> Edit Profile</h4>
                        <span className="text-muted small">Update your personal details</span>
                    </div>
                    <div className="card-body p-4">
                        <form onSubmit={handleSubmit} encType="multipart/form-data">
                            
                            <h6 className="text-uppercase text-muted fw-bold mb-3 small">Personal Information</h6>
                            <div className="row g-3">
                                <div className="col-md-6">
                                    <label className="form-label small fw-bold">Username</label>
                                    <div className="input-group">
                                        <span className="input-group-text profile-input-group-text"><User size={16} className="text-primary" /></span>
                                        <input type="text" className="form-control profile-form-control" 
                                            value={user.username} 
                                            onChange={(e) => setUser({...user, username: e.target.value})} required />
                                    </div>
                                </div>
                                <div className="col-md-6">
                                    <label className="form-label small fw-bold">Email Address</label>
                                    <div className="input-group">
                                        <span className="input-group-text profile-input-group-text"><Mail size={16} className="text-primary" /></span>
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
                                        onChange={onFileChange} 
                                    />
                                    <label className="input-group-text profile-input-group-text d-inline-flex align-items-center gap-1" htmlFor="profileUpload">
                                        <Scissors size={14} /> Edit & Upload
                                    </label>
                                </div>
                            </div>

                            <div className="mt-4 p-3 rounded-3 border border-warning border-opacity-25" style={{ background: 'rgba(255, 193, 7, 0.05)' }}>
                                <div className="d-flex align-items-center gap-2 mb-3">
                                    <Lock size={18} className="text-warning" />
                                    <h6 className="text-uppercase text-warning fw-bold mb-0 small">Security Zone</h6>
                                </div>
                                <label className="form-label small fw-bold">Change Password</label>
                                <div className="input-group">
                                    <span className="input-group-text profile-input-group-text border-warning"><KeyRound size={16} className="text-warning" /></span>
                                    <input type="password" className="form-control profile-form-control" 
                                        placeholder="Leave blank to keep current password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="d-grid gap-2 mt-4 d-md-flex justify-content-md-end">
                                <Link to="/dashboard" className="btn btn-light border">Cancel</Link>
                                <button type="submit" className="btn btn-primary px-4 shadow-sm d-inline-flex align-items-center gap-2">
                                    <Save size={16} /> Save Changes
                                </button>
                            </div>
                        </form>

                        <div className="mt-5 p-3 rounded-3 border border-danger border-opacity-50" style={{ background: 'rgba(220, 53, 69, 0.05)' }}>
                            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
                                <div>
                                    <h6 className="text-uppercase text-danger fw-bold mb-1 small">Danger Zone</h6>
                                    <p className="small text-muted mb-0">
                                        Permanently delete your account and all transaction history. This cannot be undone.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-2 fw-semibold"
                                    onClick={() => { setDeletePassword(''); setDeleteError(''); setShowDeleteModal(true); }}
                                >
                                    <Trash2 size={15} /> Delete Account
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>

      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold text-danger">Delete Account Permanently</Modal.Title>
        </Modal.Header>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setDeleteError('');
            setDeleting(true);
            try {
              await axios.delete(`${config.API_URL}/profile`, {
                data: { password: deletePassword },
                withCredentials: true,
              });
              localStorage.removeItem('username');
              setShowDeleteModal(false);
              showToast('Your account has been permanently deleted.', 'info');
              navigate('/register');
            } catch (err) {
              console.error('[Profile] Failed to delete account:', err);
              setDeleteError(err.response?.data?.message || 'Failed to delete account.');
            } finally {
              setDeleting(false);
            }
          }}
        >
          <Modal.Body>
            <p className="small text-muted">
              This will permanently erase your profile, uploaded picture, and all transactions. Enter your password to confirm.
            </p>
            {deleteError && <div className="alert alert-danger small py-2">{deleteError}</div>}
            <label className="form-label small fw-bold">Current Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter your password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowDeleteModal(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete My Account'}
            </Button>
          </Modal.Footer>
        </form>
      </Modal>
    </>
  );
}

export default Profile;