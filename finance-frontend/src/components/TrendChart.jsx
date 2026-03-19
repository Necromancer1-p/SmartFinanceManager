import { Line } from 'react-chartjs-2';

function TrendChart({ data, chartTextColor, chartGridColor }) {
  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { labels: { color: chartTextColor } } },
    scales: {
      x: { ticks: { color: chartTextColor }, grid: { display: false } },
      y: { ticks: { color: chartTextColor }, grid: { color: chartGridColor } }
    }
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
    <div className="card dashboard-card shadow p-3">
        <h5 className="text-center mb-3">📅 Spending History</h5>
        <div style={{ height: '350px' }}>
            <Line data={trendChartData} options={commonOptions} />
        </div>
    </div>
  );
}

export default TrendChart;