import { Doughnut, Bar } from 'react-chartjs-2';
import { formatINR } from '../utils/formatters';

function OverviewCharts({ data, chartTextColor, chartGridColor }) {
  const currencyTooltip = {
    callbacks: {
      label: (ctx) => `${ctx.dataset.label || ctx.label}: ${formatINR(ctx.raw)}`
    }
  };

  // 1. Chart Options
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: chartTextColor } },
      tooltip: currencyTooltip
    },
    scales: {
      x: { ticks: { color: chartTextColor }, grid: { display: false } },
      y: { ticks: { color: chartTextColor }, grid: { color: chartGridColor } }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '70%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: chartTextColor }
      },
      tooltip: currencyTooltip
    }
  };

  // 2. Data for Doughnut Chart
  const expenseChartData = {
    labels: data.expense_chart.labels,
    datasets: [{
      data: data.expense_chart.values,
      backgroundColor: ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#8b5cf6', '#06b6d4'],
      borderColor: chartGridColor,
      borderWidth: 1
    }]
  };

  // 3. Data for Bar Chart
  const comparisonChartData = {
    labels: ['Income', 'Expense'],
    datasets: [{
      label: 'Amount',
      data: [data.total_income, data.total_expense],
      backgroundColor: ['#10b981', '#ef4444'],
      borderColor: ['#059669', '#dc2626'],
      borderWidth: 1,
      borderRadius: 8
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