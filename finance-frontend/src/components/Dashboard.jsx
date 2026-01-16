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

// Register ChartJS components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

function Dashboard() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  
  // 👇 NEW: State for Filters
  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const navigate = useNavigate();

  // 👇 UPDATED: Fetch Data with Filters
  const fetchData = async (pageNum = 1) => {
    try {
      // We pass the filters as "params" to the Flask API
      const res = await axios.get(`http://localhost:5000/dashboard`, {
        params: { 
            page: pageNum, 
            q: query, 
            start_date: startDate, 
            end_date: endDate 
        },
        withCredentials: true // Important for Login Cookie
      });
      setData(res.data);
      setPage(res.data.pagination.current_page);
    } catch (err) {
      console.error("Error fetching dashboard:", err);
      if (err.response && err.response.status === 401) {
        navigate('/'); // Redirect to login if unauthorized
      }
    }
  };

  // 👇 UPDATED: Auto-refresh when filters change
  useEffect(() => {
    // Debounce can be added here, but for now simple refresh is fine
    fetchData(1); 
  }, [query, startDate, endDate]); // Runs whenever these change

  // Handle Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    try {
      await axios.post(`http://localhost:5000/delete/${id}`, {}, { withCredentials: true });
      fetchData(page); // Refresh data
    } catch (err) {
      alert("Error deleting transaction");
    }
  };

  // 👇 NEW: Handle PDF Export
  const handleExportPDF = async () => {
    try {
      const res = await axios.get('http://localhost:5000/export_pdf', {
        withCredentials: true,
        responseType: 'blob', // Important: Treat response as a file
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'finance_report.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Error downloading PDF");
    }
  };

  // Show Loading
  if (!data) return <div className="text-center mt-5"><h3>Loading... ⏳</h3></div>;

  // Chart Data Preparation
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
        <div className="d-flex justify-content-between align-items-center">
            <div>
                <h2>Welcome back, {data.username}! 👋</h2>
                <h1 className={data.balance >= 0 ? "text-success" : "text-danger"}>
                ₹ {data.balance}
                </h1>
                <p className="text-muted">
                    Income: <span className="text-success">₹{data.total_income}</span> | 
                    Expense: <span className="text-danger">₹{data.total_expense}</span>
                </p>
            </div>
            <div className="d-flex flex-column gap-2">
                <Link to="/add" className="btn btn-primary">+ Add New</Link>
                <button className="btn btn-danger" onClick={handleExportPDF}>📄 Export PDF</button>
            </div>
        </div>
      </div>

      {/* 2. 👇 NEW: Search & Filters Section */}
      <div className="card shadow-sm mb-4 p-3 bg-light">
        <div className="row g-2">
          <div className="col-md-4">
            <input type="text" className="form-control" placeholder="🔍 Search Category..." 
              value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <div className="col-md-3">
            <input type="date" className="form-control" 
              value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <input type="date" className="form-control" 
              value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="col-md-2">
            <button className="btn btn-outline-secondary w-100" onClick={() => {
                setQuery(''); setStartDate(''); setEndDate('');
            }}>Reset</button>
          </div>
        </div>
      </div>

      {/* 3. Charts Section */}
      <div className="row mb-4">
        <div className="col-md-6">
          <div className="card shadow-sm p-3">
            <h5 className="text-center">📊 Expense Breakdown</h5>
            <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
              {data.expense_chart.values.length > 0 ? (
                <Doughnut data={expenseChartData} options={{ maintainAspectRatio: false }} />
              ) : <p className="text-muted mt-5">No expenses yet.</p>}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card shadow-sm p-3">
            <h5 className="text-center">📈 Spending Trend</h5>
            <div style={{ height: '300px' }}>
               <Line data={trendChartData} options={{ maintainAspectRatio: false }} />
            </div>
          </div>
        </div>
      </div>

      {/* 4. Recent Transactions Table */}
      <div className="card shadow-sm p-4">
        <h5>Recent Transactions</h5>
        <div className="table-responsive">
            <table className="table table-hover mt-3 align-middle">
            <thead className="table-light">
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
                    <Link to={`/edit/${t.id}`} className="btn btn-sm btn-outline-warning me-2">
                        Edit
                    </Link>
                    <button onClick={() => handleDelete(t.id)} className="btn btn-sm btn-outline-danger">
                        Delete
                    </button>
                    </td>
                </tr>
                ))}
                {data.transactions.length === 0 && (
                <tr><td colSpan="5" className="text-center p-3">No transactions found matching your filters.</td></tr>
                )}
            </tbody>
            </table>
        </div>

        {/* 5. Pagination Buttons */}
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