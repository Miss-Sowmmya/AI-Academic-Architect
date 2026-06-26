import React from 'react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);

const LineChart = ({ labels = [], datasets = [], height = 260, fill = false }) => {
  const data = {
    labels,
    datasets: datasets.map((d, i) => ({
      borderColor: d.color || ['#374151', '#6366F1', '#14B8A6'][i % 3],
      backgroundColor: fill ? (d.color || '#374151') + '18' : 'transparent',
      tension: 0.4,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderWidth: 2,
      fill,
      ...d,
    })),
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: datasets.length > 1, position: 'bottom', labels: { font: { size: 12 }, color: '#6B7280', boxWidth: 12 } },
      tooltip: { backgroundColor: '#fff', titleColor: '#111827', bodyColor: '#6B7280', borderColor: '#E5E7EB', borderWidth: 1, padding: 10, cornerRadius: 8, mode: 'index', intersect: false },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9CA3AF', font: { size: 11 } } },
      y: { grid: { color: '#F3F4F6' }, ticks: { color: '#9CA3AF', font: { size: 11 } }, beginAtZero: true },
    },
  };

  return <div style={{ height }}><Line data={data} options={options} /></div>;
};

export default LineChart;
