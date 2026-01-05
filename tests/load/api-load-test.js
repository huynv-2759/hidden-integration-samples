import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // Ramp up to 10 users
    { duration: '1m', target: 50 },   // Ramp up to 50 users
    { duration: '1m', target: 100 },  // Peak at 100 users
    { duration: '30s', target: 0 },   // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.01'],   // Less than 1% of requests should fail
  },
};

const BASE_URL = __ENV.API_URL || 'http://localhost:3001';

export default function () {
  // Health check
  let healthRes = http.get(`${BASE_URL}/health`);
  check(healthRes, {
    'health check status is 200': (r) => r.status === 200,
  });

  sleep(1);

  // Simulate user flow
  let headers = { 'Content-Type': 'application/json' };
  
  // Create payment
  let paymentPayload = JSON.stringify({
    amount: 100,
    currency: 'USD',
    userId: 'test-user',
  });
  
  let paymentRes = http.post(
    `${BASE_URL}/api/payments/stripe/create`,
    paymentPayload,
    { headers }
  );
  
  check(paymentRes, {
    'payment creation status is 200': (r) => r.status === 200,
  });

  sleep(2);
}
