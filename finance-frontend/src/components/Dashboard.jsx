import TransactionTable from './TransactionTable';
import OverviewCharts from './OverviewCharts';
import TrendChart from './TrendChart';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import config from '../config'; // ✅ Import Config
import { useQuery } from '@tanstack/react-query';

// Register Chart Components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend, ArcElement, Filler);

function Dashboard() {
  // We keep the filter states, but remove the 'data' state!
  const [page, setPage] = useState(1);
  const [activeTab, setActiveTab] = useState('overview'); 
  const [query, setQuery] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  const [chartTextColor, setChartTextColor] = useState('#333');
  const [chartGridColor, setChartGridColor] = useState('rgba(0,0,0,0.1)');

  // ✅ 1. Define the fetching logic separately
  const fetchDashboardData = async () => {
      const res = await axios.get(`${config.API_URL}/dashboard`, {
          params: { page, q: query, start_date: startDate, end_date: endDate }
      });
      return res.data;
  };

  // ✅ 2. Use React Query! This single hook does EVERYTHING.
  const { data, isLoading, refetch } = useQuery({
      queryKey: ['dashboard', page, query, startDate, endDate], // Whenever these change, it auto-fetches!
      queryFn: fetchDashboardData,
  });

  // ✅ 3. Update handleDelete to refresh data tension-free
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this?")) return;
    try {
        await axios.post(`${config.API_URL}/delete/${id}`);
        refetch(); // Automatically refreshes the dashboard data
    } catch (err) {
        alert("Error deleting transaction");
    }
  };


  // 3. Handle PDF Export
  const handleExportPDF = async () => {
    try {
      // ✅ Use config.API_URL
      const res = await axios.get(`${config.API_URL}/export_pdf`, { 
          responseType: 'blob',
          withCredentials: true // ✅ Cookies send karein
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

  const handleExportExcel = async () => {
    try {
      // ✅ Use config.API_URL
      const res = await axios.get(`${config.API_URL}/export_excel`, {
        withCredentials: true,
        responseType: 'blob', 
      });
      
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'finance_data.csv'); 
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      alert("Error downloading Excel file");
    }
  };

  // 4. Watch for Theme Changes
  useEffect(() => {
    const updateTheme = () => {
      const theme = document.documentElement.getAttribute('data-bs-theme');
      if (theme === 'dark') {
        setChartTextColor('#f8f9fa'); 
        setChartGridColor('rgba(255, 255, 255, 0.1)');
      } else {
        setChartTextColor('#212529'); 
        setChartGridColor('rgba(0, 0, 0, 0.05)');
      }
    };
    updateTheme();
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-bs-theme'] });
    return () => observer.disconnect();
  }, []);

// React Query gives us a proper isLoading variable directly!
  if (isLoading || !data) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" style={{width: '3rem', height: '3rem'}} role="status">
            <span className="visually-hidden">Loading...</span>
        </div>
        <h4 className="text-white mt-3 fw-bold">Loading Financial Data... 🚀</h4>
    </div>
  );


  return (
    <div className="dashboard-wrapper">
      <div className="dashboard-area">
        <ul className="dashboard-circles">
            <li></li><li></li><li></li><li></li><li></li>
            <li></li><li></li><li></li><li></li><li></li>
        </ul>
      </div>

      <div className="container pt-4" style={{ position: 'relative', zIndex: 2 }}>
        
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
                  <button className="btn btn-success shadow fw-bold" onClick={handleExportExcel}>
                      📥 Download Excel
                  </button>
                  <button className="btn btn-danger shadow fw-bold" onClick={handleExportPDF}>
                      📄 Download PDF
                  </button>
              </div>
          </div>
        </div>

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

        <div className="tab-content mb-4 animate__animated animate__fadeInUp">
            {activeTab === 'overview' && (
                <OverviewCharts data={data} chartTextColor={chartTextColor} chartGridColor={chartGridColor} />
            )}

            {activeTab === 'trend' && (
                <TrendChart data={data} chartTextColor={chartTextColor} chartGridColor={chartGridColor} />
            )}
        </div>

        <div className="card dashboard-card shadow p-4 animate__animated animate__fadeInUp animate__delay-1s">
          <div className="d-flex justify-content-between align-items-center mb-3">
             <h4 className="fw-bold mb-0">Recent Transactions</h4>
             <button className="btn btn-sm btn-outline-secondary" onClick={() => { setQuery(''); setStartDate(''); setEndDate(''); setPage(1); }}>
                Clear Filters
             </button>
          </div>

          <div className="row g-2 mb-3">
             <div className="col-md-6">
                <input
                  type="text"
                  className="form-control"
                  placeholder="🔍 Search by category..."
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                />
             </div>
             <div className="col-md-3">
                <input
                  type="date"
                  className="form-control"
                  aria-label="Start Date"
                  value={startDate}
                  onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
                />
             </div>
             <div className="col-md-3">
                <input
                  type="date"
                  className="form-control"
                  aria-label="End Date"
                  value={endDate}
                  onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
                />
             </div>
          </div>

          {/* The clean table component handles the rest! */}
          <TransactionTable 
            data={data} 
            chartTextColor={chartTextColor} 
            handleDelete={handleDelete} 
            page={page} 
            setPage={setPage} 
          />
        </div>
        
        <div className="mb-5"></div>
      </div>
    </div>
  );
}

export default Dashboard;