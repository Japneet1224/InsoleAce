import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './styles/theme.css';
import { SmoothScrollProvider } from './components/motion';
import { CartProvider } from './context/CartContext';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SmoothScrollProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </SmoothScrollProvider>
    </BrowserRouter>
  </StrictMode>
);
