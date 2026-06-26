import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = ['#374151', '#6366F1', '#14B8A6', '#F59E0B', '#EF4444', '#10B981', '#8B5CF6', '#EC4899'];

const DoughnutChart = ({ labels = [], values = [], height = 240, cutout = '68%' }) => {
  const data = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: PALETTE.slice(0, values.length),
      borderWidth: 2,
      borderColor: '#fff',
      hoverBorderColor: '#fff',
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11.5 }, color: '#6B7280', boxWidth: 12, padding: 14 } },
      tooltip: { backgroundColor: '#fff', titleColor: '#111827', bodyColor: '#6B7280', borderColor: '#E5E7EB', borderWidth: 1, padding: 10, cornerRadius: 8 },
    },
  };

  return <div style={{ height }}><Doughnut data={data} options={options} /></div>;
};

export default DoughnutChart;
