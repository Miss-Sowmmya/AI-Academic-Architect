import React from 'react';
import { Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const BarChart = ({ labels = [], datasets = [], title, height = 260 }) => {
  const data = {
    labels,
    datasets: datasets.map((d, i) => ({
      backgroundColor: d.color || ['#374151', '#6366F1', '#14B8A6', '#F59E0B'][i % 4],
      borderRadius: 6,
      borderSkipped: false,
      ...d,
    })),
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: datasets.length > 1, position: 'bottom', labels: { font: { size: 12 }, color: '#6B7280', boxWidth: 12 } },
      title: { display: !!title, text: title, font: { size: 13, weight: '500' }, color: '#111827' },
      tooltip: { backgroundColor: '#fff', titleColor: '#111827', bodyColor: '#6B7280', borderColor: '#E5E7EB', borderWidth: 1, padding: 10, cornerRadius: 8 },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9CA3AF', font: { size: 11 } } },
      y: { grid: { color: '#F3F4F6' }, ticks: { color: '#9CA3AF', font: { size: 11 } }, beginAtZero: true },
    },
  };

  return <div style={{ height }}><Bar data={data} options={options} /></div>;
};

export default BarChart;
