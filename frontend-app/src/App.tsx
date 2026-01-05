import { BrowserRouter, Routes, Route } from 'react-router-dom';
import HomePage from './pages/Home';
import CheckoutPage from './pages/Checkout';
import PaymentCallbackPage from './pages/PaymentCallback';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/payment/callback" element={<PaymentCallbackPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
