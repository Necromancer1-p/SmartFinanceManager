import { Doughnut, Bar } from 'react-chartjs-2';

function OverviewCharts({ data, chartTextColor, chartGridColor }) {
  // 1. Chart Options
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: chartTextColor } } },
    scales: {
      x: { ticks: { color: chartTextColor }, grid: { display: false } },
      y: { ticks: { color: chartTextColor }, grid: { color: chartGridColor } }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: chartTextColor }
      }
    }
  };

  // 2. Data for Doughnut Chart
  const expenseChartData = {
    labels: data.expense_chart.labels,
    datasets: [{
      data: data.expense_chart.values,
      backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'],
      borderColor: chartGridColor,
      borderWidth: 1
    }]
  };

  // 3. Data for Bar Chart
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

  return (
    <div className="row g-4">
        <div className="col-md-6">
            <div className="card dashboard-card shadow h-100 p-3">
                <h5 className="text-center mb-3">Expense Breakdown</h5>
                <div style={{ height: '300px' }}>
                    {data.expense_chart.values.length > 0 ? (
                        <Doughnut data={expenseChartData} options={doughnutOptions} />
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
  );
}

export default OverviewCharts;