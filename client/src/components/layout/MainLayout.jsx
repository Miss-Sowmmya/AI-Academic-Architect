import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const MainLayout = () => (
  <div className="app-shell">
    <Sidebar />
    <div className="app-main">
      <Navbar />
      <main className="app-content">
        <Outlet />
      </main>
    </div>
  </div>
);

export default MainLayout;
