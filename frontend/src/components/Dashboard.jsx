import TransactionTable from './TransactionTable';
import OverviewCharts from './OverviewCharts';
import TrendChart from './TrendChart';
import TransactionModal from './TransactionModal';
import { useToast } from '../utils/toastContext';
import { useEffect, useState } from 'react';
import { Modal, Button } from 'react-bootstrap';
import axios from 'axios';
import {
  Plus, FileSpreadsheet, FileText, PieChart, TrendingUp,
  Search, Wallet, ArrowDownLeft, ArrowUpRight, Percent, X
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, 
  BarElement, Title, Tooltip, Legend, ArcElement, Filler
} from 'chart.js';
import config from '../config'; // ✅ Import Config
import { formatINR } from '../utils/formatters';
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
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const { showToast } = useToast();

  // ✅ 1. Define the fetching logic separately
  const fetchDashboardData = async () => {
      try {
          const res = await axios.get(`${config.API_URL}/dashboard`, {
              params: { page, q: query, start_date: startDate, end_date: endDate }
          });
          return res.data;
      } catch (err) {
          console.error('[Dashboard] Failed to fetch dashboard data:', err);
          throw err;
      }
  };

  // ✅ 2. Use React Query! This single hook does EVERYTHING.
  const { data, isLoading, isError, error, refetch } = useQuery({
      queryKey: ['dashboard', page, query, startDate, endDate], // Whenever these change, it auto-fetches!
      queryFn: fetchDashboardData,
  });

  // ✅ 3. Update handleDelete to refresh data tension-free
  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    const id = deleteTargetId;
    setDeleteTargetId(null);
    try {
        await axios.post(`${config.API_URL}/delete/${id}`);
        showToast('Transaction deleted.', 'success');
        refetch(); // Automatically refreshes the dashboard data
    } catch (err) {
        console.error(`[Dashboard] Failed to delete transaction ${id}:`, err);
        showToast('Error deleting transaction.', 'danger');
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
      showToast('PDF report downloaded!', 'info');
    } catch (err) {
      console.error('[Dashboard] PDF export failed:', err);
      showToast('Error downloading PDF.', 'danger');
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
      showToast('CSV export downloaded!', 'info');
    } catch (err) {
      console.error('[Dashboard] CSV/Excel export failed:', err);
      showToast('Error downloading CSV file.', 'danger');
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

  if (isError) return (
    <div className="d-flex flex-column justify-content-center align-items-center vh-100 text-center px-3">
        <h4 className="text-danger fw-bold mb-2">Failed to load dashboard</h4>
        <p className="opacity-75 mb-3">{error?.response?.data?.message || error?.message || 'Unexpected error'}</p>
        <button className="btn btn-primary rounded-pill px-4" onClick={() => refetch()}>Retry</button>
    </div>
  );

// React Query gives us a proper isLoading variable directly!
  if (isLoading || !data) return (
    <div className="dashboard-wrapper">
      <div className="container pt-4">
        <div className="card dashboard-card shadow-lg mb-4 p-4 placeholder-glow">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <span className="placeholder col-4 rounded py-3"></span>
            <span className="placeholder col-3 rounded-pill py-3"></span>
          </div>
          <div className="row g-3 mt-2">
            {[1, 2, 3, 4].map((idx) => (
              <div className="col-sm-6 col-lg-3" key={idx}>
                <div className="p-3 rounded-4 border bg-body-tertiary">
                  <span className="placeholder col-6 mb-2 rounded"></span>
                  <span className="placeholder col-8 py-2 rounded"></span>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="row g-4 mb-4 placeholder-glow">
          <div className="col-md-6">
            <div className="card dashboard-card shadow p-4" style={{ height: '320px' }}>
              <span className="placeholder col-12 h-100 rounded-3"></span>
            </div>
          </div>
          <div className="col-md-6">
            <div className="card dashboard-card shadow p-4" style={{ height: '320px' }}>
              <span className="placeholder col-12 h-100 rounded-3"></span>
            </div>
          </div>
        </div>
        <div className="card dashboard-card shadow p-4 placeholder-glow">
          <span className="placeholder col-3 mb-3 rounded"></span>
          <span className="placeholder col-12 py-4 rounded"></span>
        </div>
      </div>
    </div>
  );

  const applyDatePreset = (preset) => {
    const today = new Date();
    const toISO = (d) => {
      const yr = d.getFullYear();
      const mo = String(d.getMonth() + 1).padStart(2, '0');
      const dy = String(d.getDate()).padStart(2, '0');
      return `${yr}-${mo}-${dy}`;
    };

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'month') {
      setStartDate(toISO(new Date(today.getFullYear(), today.getMonth(), 1)));
      setEndDate(toISO(today));
    } else if (preset === '30d') {
      const past = new Date(today);
      past.setDate(today.getDate() - 30);
      setStartDate(toISO(past));
      setEndDate(toISO(today));
    } else if (preset === 'year') {
      setStartDate(toISO(new Date(today.getFullYear(), 0, 1)));
      setEndDate(toISO(today));
    }
    setPage(1);
  };

  const savingsRate = data.total_income > 0
    ? Math.round(((data.total_income - data.total_expense) / data.total_income) * 100)
    : 0;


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
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
              <div>
                  <p className="text-uppercase small fw-bold opacity-75 mb-1">Overview</p>
                  <h2 className="fw-bold mb-0">Welcome back, {data.username}</h2>
              </div>
              <div className="d-flex flex-wrap gap-2">
                  <button
                      type="button"
                      className="btn btn-primary shadow fw-semibold d-inline-flex align-items-center gap-2 rounded-pill px-3"
                      onClick={() => { setEditingTx(null); setShowTxModal(true); }}
                  >
                      <Plus size={18} /> Add Transaction
                  </button>
                  <button className="btn btn-outline-success shadow-sm fw-semibold d-inline-flex align-items-center gap-2 rounded-pill px-3" onClick={handleExportExcel}>
                      <FileSpreadsheet size={18} /> Export CSV
                  </button>
                  <button className="btn btn-outline-danger shadow-sm fw-semibold d-inline-flex align-items-center gap-2 rounded-pill px-3" onClick={handleExportPDF}>
                      <FileText size={18} /> Export PDF
                  </button>
              </div>
          </div>

          <div className="row g-3 mt-3">
              <div className="col-sm-6 col-lg-3">
                  <div className="p-3 rounded-4 border bg-body-tertiary h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="small fw-semibold opacity-75">Net Balance</span>
                          <Wallet size={18} className="text-primary" />
                      </div>
                      <h4 className={`fw-bold mb-0 tabular-nums ${data.balance >= 0 ? "text-success" : "text-danger"}`}>
                          {formatINR(data.balance)}
                      </h4>
                  </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                  <div className="p-3 rounded-4 border bg-body-tertiary h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="small fw-semibold opacity-75">Total Income</span>
                          <ArrowDownLeft size={18} className="text-success" />
                      </div>
                      <h4 className="fw-bold mb-0 text-success tabular-nums">
                          {formatINR(data.total_income)}
                      </h4>
                  </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                  <div className="p-3 rounded-4 border bg-body-tertiary h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="small fw-semibold opacity-75">Total Expense</span>
                          <ArrowUpRight size={18} className="text-danger" />
                      </div>
                      <h4 className="fw-bold mb-0 text-danger tabular-nums">
                          {formatINR(data.total_expense)}
                      </h4>
                  </div>
              </div>
              <div className="col-sm-6 col-lg-3">
                  <div className="p-3 rounded-4 border bg-body-tertiary h-100">
                      <div className="d-flex justify-content-between align-items-center mb-2">
                          <span className="small fw-semibold opacity-75">Savings Rate</span>
                          <Percent size={18} className="text-info" />
                      </div>
                      <h4 className={`fw-bold mb-0 tabular-nums ${savingsRate >= 0 ? "text-info" : "text-danger"}`}>
                          {savingsRate}%
                      </h4>
                  </div>
              </div>
          </div>
        </div>

        <ul className="nav nav-pills mb-3 justify-content-center animate__animated animate__fadeInUp">
            <li className="nav-item">
                <button 
                    className={`nav-link px-4 rounded-pill fw-bold d-inline-flex align-items-center gap-2 ${activeTab === 'overview' ? 'active' : 'bg-body-tertiary text-body border'}`}
                    onClick={() => setActiveTab('overview')}
                >
                    <PieChart size={16} /> Overview
                </button>
            </li>
            <li className="nav-item ms-3">
                <button 
                    className={`nav-link px-4 rounded-pill fw-bold d-inline-flex align-items-center gap-2 ${activeTab === 'trend' ? 'active' : 'bg-body-tertiary text-body border'}`}
                    onClick={() => setActiveTab('trend')}
                >
                    <TrendingUp size={16} /> Daily Trend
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
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
             <h4 className="fw-bold mb-0">Recent Transactions</h4>
             <div className="d-flex flex-wrap gap-2 align-items-center">
                <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => applyDatePreset('month')}>
                  This Month
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => applyDatePreset('30d')}>
                  Last 30 Days
                </button>
                <button type="button" className="btn btn-sm btn-outline-primary rounded-pill" onClick={() => applyDatePreset('year')}>
                  This Year
                </button>
                <button className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1 rounded-pill" onClick={() => { setQuery(''); applyDatePreset('all'); }}>
                   <X size={14} /> Clear Filters
                </button>
             </div>
          </div>

          <div className="row g-2 mb-3">
             <div className="col-md-6">
                <div className="input-group">
                  <span className="input-group-text bg-transparent"><Search size={16} /></span>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Search by category..."
                    value={query}
                    onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  />
                </div>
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
            onEdit={(tx) => { setEditingTx(tx); setShowTxModal(true); }}
            handleDelete={(id) => setDeleteTargetId(id)} 
            page={page} 
            setPage={setPage} 
          />
        </div>
        
        <div className="mb-5"></div>
      </div>

      <TransactionModal
        show={showTxModal}
        onHide={() => setShowTxModal(false)}
        transaction={editingTx}
        onSaved={() => refetch()}
      />

      <Modal show={Boolean(deleteTargetId)} onHide={() => setDeleteTargetId(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="fw-bold">Delete Transaction</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to delete this transaction? This action cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="light" onClick={() => setDeleteTargetId(null)}>Cancel</Button>
          <Button variant="danger" onClick={handleConfirmDelete}>Delete</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default Dashboard;