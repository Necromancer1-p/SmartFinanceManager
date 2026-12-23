import { Line } from 'react-chartjs-2';
import { Calendar } from 'lucide-react';
import { formatINR } from '../utils/formatters';

function TrendChart({ data, chartTextColor, chartGridColor }) {
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: chartTextColor } },
      tooltip: {
        callbacks: {
          label: (ctx) => `${ctx.dataset.label}: ${formatINR(ctx.raw)}`
        }
      }
    },
    scales: {
      x: { ticks: { color: chartTextColor }, grid: { display: false } },
      y: { ticks: { color: chartTextColor }, grid: { color: chartGridColor } }
    }
  };

  const trendChartData = {
    labels: data.trend_chart.labels,
    datasets: [{
      label: 'Daily Spending',
      data: data.trend_chart.values,
      borderColor: '#6366f1',
      backgroundColor: (context) => {
        const ctx = context.chart.ctx;
        const gradient = ctx.createLinearGradient(0, 0, 0, 400);
        gradient.addColorStop(0, 'rgba(99, 102, 241, 0.45)');
        gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');
        return gradient;
      },
      fill: true,
      tension: 0.4,
      pointRadius: 4
    }]
  };

  return (
    <div className="card dashboard-card shadow p-3">
        <h5 className="text-center mb-3 d-flex align-items-center justify-content-center gap-2">
          <Calendar size={18} /> Spending History
        </h5>
        <div style={{ height: '350px' }}>
            {data.trend_chart.values.length > 0 ? (
              <Line data={trendChartData} options={commonOptions} />
            ) : (
              <p className="text-center mt-5 opacity-50">No expense history yet.</p>
            )}
        </div>
    </div>
  );
}

export default TrendChart;