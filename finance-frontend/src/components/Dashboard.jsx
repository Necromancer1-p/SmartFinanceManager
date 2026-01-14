import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
} from 'chart.js';

// Register ChartJS components (Required for React)
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

function Dashboard() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  // Fetch Data Function
  const fetchData = async (pageNum = 1) => {
    try {
      const res = await axios.get(`http://localhost:5000/dashboard?page=${pageNum}`, {
        withCredentials: true // IMPORTANT: Sends the login cookie
      });
      setData(res.data);
      setPage(res.data.pagination.current_page);
    } catch (err) {
      console.error("Error fetching dashboard:", err);
      if (err.response && err.response.status === 401) {
        navigate('/'); // If not logged in, kick to login page
      }
    }
  };

  // Initial Load
  useEffect(() => {
    fetchData();
  }, []);

  // Handle Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    try {
      await axios.post(`http://localhost:5000/delete/${id}`, {}, { withCredentials: true });
      fetchData(page); // Refresh data after delete
    } catch (err) {
      alert("Error deleting transaction");
    }
  };

  // Show Loading while fetching
  if (!data) return <div className="text-center mt-5"><h3>Loading... ⏳</h3></div>;

  // Prepare Chart Data Structure
  const expenseChartData = {
    labels: data.expense_chart.labels,
    datasets: [{
      data: data.expense_chart.values,
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40']
    }]
  };

  const trendChartData = {
    labels: data.trend_chart.labels,
    datasets: [{
      label: 'Daily Spending (₹)',
      data: data.trend_chart.values,
      borderColor: 'rgb(75, 192, 192)',
      backgroundColor: 'rgba(75, 192, 192, 0.5)',
      tension: 0.3
    }]
  };

  return (
    <div className="animate-fade-in">
      {/* 1. Header & Stats */}
      <div className="card shadow-sm mb-4 p-4">
        <h2>Welcome back, {data.username}! 👋</h2>
        <h1 className={data.balance >= 0 ? "text-success" : "text-danger"}>
          ₹ {data.balance}
        </h1>
        <p className="text-muted">Total Income: <span className="text-success">₹{data.total_income}</span> | Total Expense: <span className="text-danger">₹{data.total_expense}</span></p>
        
        <div className="d-flex gap-2">
           <Link to="/add" className="btn btn-primary">+ Add New</Link>
           {/* You can add PDF export button here later */}
        </div>
      </div>

      {/* 2. Charts Section */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="card shadow-sm p-3">
            <h5>📊 Expense Breakdown</h5>
            <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
              {data.expense_chart.values.length > 0 ? (
                <Doughnut data={expenseChartData} options={{ maintainAspectRatio: false }} />
              ) : <p className="text-muted mt-5">No expenses yet.</p>}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card shadow-sm p-3">
            <h5>📈 Spending Trend</h5>
            <div style={{ height: '300px' }}>
               <Line data={trendChartData} options={{ maintainAspectRatio: false }} />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Recent Transactions Table */}
      <div className="card shadow-sm p-4">
        <h5>Recent Transactions</h5>
        <table className="table table-hover mt-3">
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.transactions.map((t) => (
              <tr key={t.id}>
                <td>{t.date}</td>
                <td>{t.category}</td>
                <td>
                  <span className={`badge ${t.type === 'Income' ? 'bg-success' : 'bg-danger'}`}>
                    {t.type}
                  </span>
                </td>
                <td>₹ {t.amount}</td>
                <td>
                  <button onClick={() => handleDelete(t.id)} className="btn btn-sm btn-outline-danger">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {data.transactions.length === 0 && (
              <tr><td colSpan="5" className="text-center">No transactions found.</td></tr>
            )}
          </tbody>
        </table>

        {/* 4. Pagination Buttons */}
        <div className="d-flex justify-content-center gap-2 mt-3">
          <button 
            className="btn btn-outline-secondary" 
            disabled={page === 1}
            onClick={() => fetchData(page - 1)}
          >
            Previous
          </button>
          <span className="align-self-center">Page {data.pagination.current_page} of {data.pagination.total_pages}</span>
          <button 
            className="btn btn-outline-secondary"
            disabled={page === data.pagination.total_pages}
            onClick={() => fetchData(page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;