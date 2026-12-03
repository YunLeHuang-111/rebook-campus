import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/global.css';
// 5／6 號頁面共用的版面樣式（原 4 號設計原型的 proto-* class，頁面已轉正）
import './styles/pages.css';
import { App } from './App';
import { createServices } from './app/services';

const services = createServices();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App services={services} />
  </StrictMode>,
);
