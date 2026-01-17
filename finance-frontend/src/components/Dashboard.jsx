import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';

// Register Chart Components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler);

function Dashboard() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('overview'); // State for Tabs
  
  // Filters
  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Theme State for Charts
  const [chartTextColor, setChartTextColor] = useState('#333');
  const [chartGridColor, setChartGridColor] = useState('rgba(0,0,0,0.1)');

  const navigate = useNavigate();

  // 1. Fetch Data
  const fetchData = async (pageNum = 1) => {
    try {
      const res = await axios.get(`http://localhost:5000/dashboard`, {
        params: { page: pageNum, q: query, start_date: startDate, end_date: endDate },
        withCredentials: true 
      });
      setData(res.data);
      setPage(res.data.pagination.current_page);
    } catch (err) {
      console.error("Error fetching dashboard:", err);
      if (err.response && err.response.status === 401) {
        localStorage.removeItem('username');
        navigate('/login'); 
      }
    }
  };

  useEffect(() => { fetchData(1); }, [query, startDate, endDate]); 

  // 2. Handle Deletion
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    try {
      await axios.post(`http://localhost:5000/delete/${id}`, {}, { withCredentials: true });
      fetchData(page); 
    } catch (err) {
      alert("Error deleting transaction");
    }
  };

  // 3. Handle PDF Export
  const handleExportPDF = async () => {
    try {
      const res = await axios.get('http://localhost:5000/export_pdf', { withCredentials: true, responseType: 'blob' });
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

  const handleExportExcel = async () => {
    try {
      const res = await axios.get('http://localhost:5000/export_excel', {
        withCredentials: true,
        responseType: 'blob', // Important for file download
      });
      
      // Create a link to download the file
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'finance_data.csv'); // File name
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Error downloading Excel file");
    }
  };

  // 4. Watch for Theme Changes (Dark/Light)
  useEffect(() => {
    const updateTheme = () => {
      const theme = document.documentElement.getAttribute('data-bs-theme');
      if (theme === 'dark') {
        setChartTextColor('#f8f9fa'); // White Text
        setChartGridColor('rgba(255, 255, 255, 0.1)');
      } else {
        setChartTextColor('#212529'); // Dark Text
        setChartGridColor('rgba(0, 0, 0, 0.05)');
      }
    };
    // Check initially
    updateTheme();
    // Observe changes
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
    return () => observer.disconnect();
  }, []);

  if (!data) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" style={{width: '3rem', height: '3rem'}} role="status">
            <span className="visually-hidden">Loading...</span>
        </div>
        <h4 className="text-white mt-3 fw-bold">Loading Financial Data... 🚀</h4>
    </div>
  );

  // --- CHART CONFIGS (Now using Dynamic Colors) ---
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: chartTextColor } } },
    scales: {
      x: { ticks: { color: chartTextColor }, grid: { display: false } },
      y: { ticks: { color: chartTextColor }, grid: { color: chartGridColor } }
    }
  };

  const expenseChartData = {
    labels: data.expense_chart.labels,
    datasets: [{
      data: data.expense_chart.values,
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'],
      borderColor: chartGridColor,
      borderWidth: 1
    }]
  };

  const comparisonChartData = {
    labels: ['Income', 'Expense'],
    datasets: [{
      label: 'Amount (₹)',
      data: [data.total_income, data.total_expense],
      backgroundColor: ['#2ecc71', '#e74c3c'],
      borderColor: ['#27ae60', '#c0392b'],
      borderWidth: 1
    }]
  };

  const trendChartData = {
    labels: data.trend_chart.labels,
    datasets: [{
      label: 'Daily Spending (₹)',
      data: data.trend_chart.values,
      borderColor: '#6a11cb',
      backgroundColor: (context) => {
        const ctx = context.chart.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(106, 17, 203, 0.5)');
        gradient.addColorStop(1, 'rgba(106, 17, 203, 0.0)');
        return gradient;
      },
      fill: true,
      tension: 0.4,
      pointRadius: 4
    }]
  };

  return (
    <div className="dashboard-wrapper">
      {/* 1. Rising Squares Background */}
      <div className="dashboard-area">
        <ul className="dashboard-circles">
            <li></li><li></li><li></li><li></li><li></li>
            <li></li><li></li><li></li><li></li><li></li>
        </ul>
      </div>

      <div className="container pt-4" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* 2. Welcome Card */}
        <div className="card dashboard-card shadow-lg mb-4 p-4 animate__animated animate__fadeInDown">
          <div className="d-flex justify-content-between align-items-center flex-wrap">
              <div>
                  <h2 className="fw-bold">Welcome back, {data.username}! 👋</h2>
                  <h5 className="opacity-75">Current Balance</h5>
                  <h1 className={`display-4 fw-bold ${data.balance >= 0 ? "text-success" : "text-danger"}`}>
                    ₹ {data.balance}
                  </h1>
              </div>
              <div className="d-flex flex-column gap-2">
                  <Link to="/add" className="btn btn-primary btn-lg shadow fw-bold">+ Add Transaction</Link>
                  
                  {/* ✅ NEW EXCEL BUTTON */}
                  <button className="btn btn-success shadow fw-bold" onClick={handleExportExcel}>
                      📥 Download Excel
                  </button>
                  
                  <button className="btn btn-danger shadow fw-bold" onClick={handleExportPDF}>
                      📄 Download PDF
                  </button>
              </div>
          </div>
        </div>

        {/* 3. Tabs for Charts */}
        <ul className="nav nav-pills mb-3 justify-content-center animate__animated animate__fadeInUp">
            <li className="nav-item">
                <button 
                    className={`nav-link px-4 rounded-pill fw-bold ${activeTab === 'overview' ? 'active' : 'bg-white text-dark opacity-75'}`}
                    onClick={() => setActiveTab('overview')}
                >
                    📊 Overview
                </button>
            </li>
            <li className="nav-item ms-3">
                <button 
                    className={`nav-link px-4 rounded-pill fw-bold ${activeTab === 'trend' ? 'active' : 'bg-white text-dark opacity-75'}`}
                    onClick={() => setActiveTab('trend')}
                >
                    📈 Daily Trend
                </button>
            </li>
        </ul>

        {/* 4. Tab Content (Charts) */}
        <div className="tab-content mb-4 animate__animated animate__fadeInUp">
            {activeTab === 'overview' && (
                <div className="row g-4">
                    <div className="col-md-6">
                        <div className="card dashboard-card shadow h-100 p-3">
                            <h5 className="text-center mb-3">Expense Breakdown</h5>
                            <div style={{ height: '300px' }}>
                                {data.expense_chart.values.length > 0 ? (
                                    <Doughnut data={expenseChartData} options={{ ...commonOptions, plugins: { legend: { position: 'bottom', labels: { color: chartTextColor } } } }} />
                                ) : <p className="text-center mt-5 opacity-50">No expenses yet.</p>}
                            </div>
                        </div>
                    </div>
                    <div className="col-md-6">
                        <div className="card dashboard-card shadow h-100 p-3">
                            <h5 className="text-center mb-3">Income vs Expense</h5>
                            <div style={{ height: '300px' }}>
                                <Bar data={comparisonChartData} options={commonOptions} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'trend' && (
                <div className="card dashboard-card shadow p-3">
                    <h5 className="text-center mb-3">📅 Spending History</h5>
                    <div style={{ height: '350px' }}>
                        <Line data={trendChartData} options={commonOptions} />
                    </div>
                </div>
            )}
        </div>

        {/* 5. Filters & Transactions Table */}
        <div className="card dashboard-card shadow p-4 animate__animated animate__fadeInUp animate__delay-1s">
          <div className="d-flex justify-content-between align-items-center mb-3">
             <h4 className="fw-bold mb-0">Recent Transactions</h4>
             <button className="btn btn-sm btn-outline-secondary" onClick={() => { setQuery(''); setStartDate(''); setEndDate(''); }}>
                Clear Filters
             </button>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-md-4">
              <input type="text" className="form-control" placeholder="Search category..." 
                value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="col-md-3">
              <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="col-md-3">
              <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
            <div className="col-md-2">
                <button className="btn btn-secondary w-100" onClick={() => fetchData(1)}>Filter</button>
            </div>
          </div>

          <div className="table-responsive">
              <table className="table table-hover mt-2 align-middle" style={{ color: chartTextColor }}>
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
                        <span className={`badge ${t.type === 'Income' ? 'bg-success' : 'bg-danger'}`}>{t.type}</span>
                      </td>
                      <td className="fw-bold">₹ {t.amount}</td>
                      <td>
                      <Link to={`/edit/${t.id}`} className="btn btn-sm btn-outline-warning me-2">✏️</Link>
                      <button onClick={() => handleDelete(t.id)} className="btn btn-sm btn-outline-danger">🗑️</button>
                      </td>
                  </tr>
                  ))}
                  {data.transactions.length === 0 && (
                  <tr><td colSpan="5" className="text-center p-3 opacity-50">No transactions found.</td></tr>
                  )}
              </tbody>
              </table>
          </div>

          {/* Pagination */}
          <div className="d-flex justify-content-center gap-2 mt-3">
            <button className="btn btn-sm btn-outline-primary" disabled={page === 1} onClick={() => fetchData(page - 1)}>Previous</button>
            <span className="align-self-center small">Page {data.pagination.current_page} of {data.pagination.total_pages}</span>
            <button className="btn btn-sm btn-outline-primary" disabled={page === data.pagination.total_pages} onClick={() => fetchData(page + 1)}>Next</button>
          </div>
        </div>
        
        {/* Bottom Spacer */}
        <div className="mb-5"></div>
      </div>
    </div>
  );
}

export default Dashboard;