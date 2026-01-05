import React, { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trackPurchase } from '../utils/analytics';

const PaymentCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const status = searchParams.get('status');
  const transactionId = searchParams.get('transaction_id');

  useEffect(() => {
    if (status === 'success' && transactionId) {
      trackPurchase({
        transactionId,
        value: 100,
        currency: 'USD',
        items: [],
      });
    }
  }, [status, transactionId]);

  return (
    <div style={{ padding: '20px' }}>
      <h1>Payment {status === 'success' ? 'Successful' : 'Failed'}</h1>
      {transactionId && <p>Transaction ID: {transactionId}</p>}
    </div>
  );
};

export default PaymentCallbackPage;
