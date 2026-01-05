# Backend API - Payment Gateway

Backend API với nhiều tích hợp payment gateway và services **KHÔNG qua NPM**.

## Hidden Knowledge / Tri thức ẩn

### 1. Payment Gateways - Direct API Integration
- **Stripe**: Không dùng `@stripe/stripe-js`, gọi REST API trực tiếp
- **Momo**: Không có SDK chính thức, implement custom với HMAC signature
- **VNPay**: Custom implementation với thuật toán checksum riêng
- **ZaloPay**: REST API trực tiếp, MAC signing algorithm đặc biệt

### 2. Cloud Services - Manual Implementation
- **AWS S3**: KHÔNG dùng `aws-sdk`, implement AWS Signature V4 manually
- **Elasticsearch**: REST API trực tiếp, không dùng `@elastic/elasticsearch`

### 3. Communication Services
- **SendGrid**: Direct REST API, không dùng `@sendgrid/mail`
- **Twilio**: Custom REST implementation

### 4. Analytics & Tracking
- **Mixpanel**: Direct HTTP API với base64 encoding
- **Segment**: REST API với Basic Auth

### 5. Internal Services
- **Auth Service**: Custom microservice protocol
- **Notification Service**: Proprietary internal API
- **Fraud Detection**: ML service với custom endpoints

### 6. Custom Libraries (từ GitHub/internal)
- `utils/crypto.utils.ts`: Company crypto library (không từ NPM)
- `utils/logger.utils.ts`: Custom structured logger

## API Endpoints có thể đọc được tri thức

```typescript
// Stripe
https://api.stripe.com/v1/payment_intents

// Momo (Vietnam)
https://payment.momo.vn/v2/gateway/api/create

// VNPay (Vietnam)
https://sandbox.vnpayment.vn/paymentv2/vpcpay.html

// ZaloPay (Vietnam)
https://sb-openapi.zalopay.vn/v2/create

// SendGrid
https://api.sendgrid.com/v3/mail/send

// Mixpanel
https://api.mixpanel.com/track

// Segment
https://api.segment.io/v1/track

// Internal services
http://internal-auth.company.local:3001
http://ml-fraud.company.local:5000
```

## Environment Variables Revealing Integrations

Xem `.env.example` để thấy tất cả các services được tích hợp.

## Dependencies

Chỉ có basic packages trong `package.json`:
- express, axios, pg, redis (standard)
- KHÔNG có: @stripe/*, aws-sdk, @sendgrid/*, @elastic/*, etc.
