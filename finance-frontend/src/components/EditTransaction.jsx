import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate, useParams } from 'react-router-dom';

function EditTransaction() {
  const { id } = useParams(); // Get the ID from the URL (e.g., /edit/5)
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    amount: '',
    category: '',
    type: 'Expense',
    date: ''
  });

  // 1. Fetch Old Data on Load
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/edit/${id}`, { withCredentials: true });
        setFormData(res.data);
      } catch (err) {
        alert("Error loading transaction!");
        navigate('/dashboard');
      }
    };
    fetchData();
  }, [id, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // 2. Submit Updates
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`http://localhost:5000/edit/${id}`, formData, { withCredentials: true });
      alert('Transaction Updated! ✅');
      navigate('/dashboard');
    } catch (err) {
      alert('Error updating transaction');
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-6">
        <div className="card shadow p-4">
          <h3 className="mb-4">✏️ Edit Transaction</h3>
          
          <form onSubmit={handleSubmit}>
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

            <div className="mb-3">
              <label>Date</label>
              <input type="date" name="date" className="form-control" 
                value={formData.date} onChange={handleChange} required />
            </div>

            <div className="mb-3">
              <label>Category</label>
              <input type="text" name="category" className="form-control" 
                value={formData.category} onChange={handleChange} required />
            </div>

            <div className="mb-3">
              <label>Amount (₹)</label>
              <input type="number" step="0.01" name="amount" className="form-control" 
                value={formData.amount} onChange={handleChange} required />
            </div>

            <button type="submit" className="btn btn-warning w-100">Update Transaction</button>
            <button type="button" className="btn btn-secondary w-100 mt-2" onClick={() => navigate('/dashboard')}>Cancel</button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default EditTransaction;