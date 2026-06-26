import React from 'react';

const PageHeader = ({ title, subtitle, actions }) => (
  <div className="page-header">
    <div>
      <h1 className="page-title">{title}</h1>
      {subtitle && <p className="page-sub">{subtitle}</p>}
    </div>
    {actions && <div className="d-flex align-items-center gap-2 flex-wrap">{actions}</div>}
  </div>
);

export default PageHeader;
