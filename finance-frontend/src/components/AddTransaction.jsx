import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

function AddTransaction() {
  const navigate = useNavigate();
  
  // 1. State for form fields
  const [formData, setFormData] = useState({
    amount: '',
    category: '',
    type: 'Expense', // Default value
    date: new Date().toISOString().split('T')[0] // Default to today (YYYY-MM-DD)
  });

  const [error, setError] = useState('');

  // 2. Handle Input Changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // 3. Handle Form Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Call the Flask API
      const res = await axios.post('http://localhost:5000/add', 
        formData, 
        { withCredentials: true } // CRITICAL: Sends the login cookie
      );

      if (res.data.status === 'success') {
        alert('Transaction Added Successfully! ✅');
        navigate('/dashboard'); // Go back to dashboard
      }
    } catch (err) {
      console.error(err);
      setError('Error adding transaction. Please try again.');
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-6">
        <div className="card shadow p-4">
          <h3 className="mb-4">💸 Add Transaction</h3>
          
          {error && <div className="alert alert-danger">{error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Type Selection (Income vs Expense) */}
            <div className="mb-3 text-center">
              <div className="btn-group" role="group">
                <input type="radio" className="btn-check" name="type" id="expense" 
                  value="Expense" checked={formData.type === 'Expense'} onChange={handleChange} />
                <label className="btn btn-outline-danger" htmlFor="expense">📉 Expense</label>

                <input type="radio" className="btn-check" name="type" id="income" 
                  value="Income" checked={formData.type === 'Income'} onChange={handleChange} />
                <label className="btn btn-outline-success" htmlFor="income">📈 Income</label>
              </div>
            </div>

            {/* Date */}
            <div className="mb-3">
              <label>Date</label>
              <input type="date" name="date" className="form-control" 
                value={formData.date} onChange={handleChange} required />
            </div>

            {/* Category */}
            <div className="mb-3">
              <label>Category</label>
              <input type="text" name="category" className="form-control" placeholder="e.g. Food, Travel"
                value={formData.category} onChange={handleChange} required />
            </div>

            {/* Amount */}
            <div className="mb-3">
              <label>Amount (₹)</label>
              <input type="number" step="0.01" name="amount" className="form-control" placeholder="0.00"
                value={formData.amount} onChange={handleChange} required />
            </div>

            <button type="submit" className="btn btn-primary w-100">Save Transaction</button>
            <button type="button" className="btn btn-secondary w-100 mt-2" onClick={() => navigate('/dashboard')}>Cancel</button>
          </form>
        </div>
      </div>
    </div>
  );
}

// 👇 THIS WAS MISSING!
export default AddTransaction;