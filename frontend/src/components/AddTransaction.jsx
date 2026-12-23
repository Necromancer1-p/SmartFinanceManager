import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { PlusCircle, TrendingDown, TrendingUp } from 'lucide-react';
import config from '../config'; // ✅ Import Config
import { useToast } from '../utils/toastContext';

function AddTransaction() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  
  const [formData, setFormData] = useState({
    amount: '',
    category: '',
    type: 'Expense',
    date: new Date().toISOString().split('T')[0]
  });

  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // ✅ CREATE COPY & CLEAN CATEGORY
      const payload = { ...formData };
      
      // Strip emojis/unsupported symbols while keeping letters, digits, spaces, and basic punctuation
      payload.category = payload.category.replace(/[^\w\s&/.-]/g, '').trim();

      // ✅ Use config.API_URL
      const res = await axios.post(`${config.API_URL}/add`, payload, { withCredentials: true }); // Note: Send 'payload' instead of 'formData'
      
      if (res.data.status === 'success') {
        showToast('Transaction Added Successfully!', 'success');
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      const errors = err.response?.data?.errors;
      const firstError = errors ? Object.values(errors).flat()[0] : null;
      setError(firstError || err.response?.data?.message || 'Error adding transaction. Please try again.');
    }
  };

  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-area">
        <ul className="dashboard-circles">
            <li></li><li></li><li></li><li></li><li></li>
            <li></li><li></li><li></li><li></li><li></li>
        </ul>
      </div>

      <div className="container pt-5" style={{ position: 'relative', zIndex: 2 }}>
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card dashboard-card shadow-lg p-4 animate__animated animate__fadeInDown">
              <div className="text-center mb-4">
                  <h2 className="fw-bold d-inline-flex align-items-center gap-2"><PlusCircle size={26} className="text-primary" /> Add Transaction</h2>
                  <p className="opacity-75">Track your spending or income</p>
              </div>
              
              {error && <div className="alert alert-danger">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-4 text-center">
                  <div className="btn-group w-100" role="group">
                    <input type="radio" className="btn-check" name="type" id="expense" 
                      value="Expense" checked={formData.type === 'Expense'} onChange={handleChange} />
                    <label className="btn btn-outline-danger btn-lg d-inline-flex align-items-center justify-content-center gap-2" htmlFor="expense"><TrendingDown size={18} /> Expense</label>

                    <input type="radio" className="btn-check" name="type" id="income" 
                      value="Income" checked={formData.type === 'Income'} onChange={handleChange} />
                    <label className="btn btn-outline-success btn-lg d-inline-flex align-items-center justify-content-center gap-2" htmlFor="income"><TrendingUp size={18} /> Income</label>
                  </div>
                </div>

                <div className="mb-3">
                  <label className="fw-bold small opacity-75">DATE</label>
                  <input type="date" name="date" className="form-control form-control-lg" 
                    value={formData.date} onChange={handleChange} required />
                </div>

                <div className="mb-3">
                  <label className="fw-bold small opacity-75">CATEGORY</label>
                  <input type="text" name="category" list="categoryOptions" className="form-control form-control-lg" 
                    placeholder="e.g. Food, Travel" value={formData.category} onChange={handleChange} required />
                  
                  <datalist id="categoryOptions">
                    <option value="Food 🍔" />
                    <option value="Travel 🚕" />
                    <option value="Groceries 🥦" />
                    <option value="Rent 🏠" />
                    <option value="Salary 💰" />
                    <option value="UPI Transfer 📱" />
                    <option value="Entertainment 🎬" />
                  </datalist>
                </div>

                <div className="mb-4">
                  <label className="fw-bold small opacity-75">AMOUNT (₹)</label>
                  <div className="input-group input-group-lg">
                    <span className="input-group-text">₹</span>
                    <input type="number" step="0.01" name="amount" className="form-control" placeholder="0.00"
                      value={formData.amount} onChange={handleChange} required />
                  </div>
                </div>

                <div className="d-grid gap-2">
                  <button type="submit" className="btn btn-primary btn-lg shadow rounded-pill fw-bold">
                    Save Transaction
                  </button>
                  <Link to="/dashboard" className="btn btn-light text-muted mt-2">Cancel</Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddTransaction;