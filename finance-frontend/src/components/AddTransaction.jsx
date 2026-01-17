import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';

function AddTransaction() {
  const navigate = useNavigate();
  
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
      const res = await axios.post('http://localhost:5000/add', formData, { withCredentials: true });
      if (res.data.status === 'success') {
        alert('Transaction Added Successfully! ✅');
        navigate('/dashboard');
      }
    } catch (err) {
      console.error(err);
      setError('Error adding transaction. Please try again.');
    }
  };

  return (
    <div className="dashboard-wrapper">
      {/* 1. Background Animation */}
      <div className="dashboard-area">
        <ul className="dashboard-circles">
            <li></li><li></li><li></li><li></li><li></li>
            <li></li><li></li><li></li><li></li><li></li>
        </ul>
      </div>

      <div className="container pt-5" style={{ position: 'relative', zIndex: 2 }}>
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            
            {/* 2. Glass Card */}
            <div className="card dashboard-card shadow-lg p-4 animate__animated animate__fadeInDown">
              <div className="text-center mb-4">
                  <h2 className="fw-bold">💸 Add Transaction</h2>
                  <p className="opacity-75">Track your spending or income</p>
              </div>
              
              {error && <div className="alert alert-danger">{error}</div>}

              <form onSubmit={handleSubmit}>
                
                {/* Type Selection */}
                <div className="mb-4 text-center">
                  <div className="btn-group w-100" role="group">
                    <input type="radio" className="btn-check" name="type" id="expense" 
                      value="Expense" checked={formData.type === 'Expense'} onChange={handleChange} />
                    <label className="btn btn-outline-danger btn-lg" htmlFor="expense">📉 Expense</label>

                    <input type="radio" className="btn-check" name="type" id="income" 
                      value="Income" checked={formData.type === 'Income'} onChange={handleChange} />
                    <label className="btn btn-outline-success btn-lg" htmlFor="income">📈 Income</label>
                  </div>
                </div>

                {/* Date */}
                <div className="mb-3">
                  <label className="fw-bold small opacity-75">DATE</label>
                  <input type="date" name="date" className="form-control form-control-lg" 
                    value={formData.date} onChange={handleChange} required />
                </div>

                {/* Category with Suggestions */}
                <div className="mb-3">
                  <label className="fw-bold small opacity-75">CATEGORY</label>
                  <input type="text" name="category" list="categoryOptions" className="form-control form-control-lg" 
                    placeholder="e.g. Food, Travel" value={formData.category} onChange={handleChange} required />
                  
                  {/* The Original Datalist! */}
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

                {/* Amount */}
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
                    Save Transaction ✅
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