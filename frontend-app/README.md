# Frontend App - E-Commerce Platform

React/TypeScript frontend với nhiều tích hợp tracking và services **KHÔNG qua NPM**.

## Hidden Knowledge / Tri thức ẩn

### 1. Analytics & Tracking - Custom Implementations
- **Google Analytics 4**: Direct Measurement Protocol API, không dùng `gtag.js` hay `@analytics/*`
- **Facebook Pixel**: Manual script loading, có cả Conversion API server-side
- **TikTok Pixel**: Direct integration trong HTML
- **Hotjar**: Script loading manual
- **Mixpanel**: Custom REST API implementation

### 2. Maps & Location
- **Google Maps**: Script tag loading, KHÔNG dùng `@googlemaps/js-api-loader`
- Custom geocoding, directions, places API wrappers

### 3. Error Tracking
- **Sentry**: Manual REST API, KHÔNG dùng `@sentry/browser`
- Custom event capture và stack trace parsing

### 4. Chat & Support
- **Intercom**: Manual widget loading, không dùng `@intercom/*`

### 5. Security & Verification
- **Cloudflare Turnstile**: Direct script loading (thay cho reCAPTCHA)
- **Device Fingerprinting**: Custom implementation với Canvas, WebGL, Audio

### 6. Real-time Communication
- **WebSocket**: Custom protocol, KHÔNG dùng `socket.io-client`
- Proprietary notification service

### 7. Feature Flags & A/B Testing
- Custom feature flags service (không dùng LaunchDarkly, Split.io)
- Proprietary A/B testing endpoint

### 8. CDN & Assets
- Custom CDN với asset manifest
- Image optimization với query parameters

### 9. Storage
- Encrypted localStorage wrapper
- Custom secure storage implementation

## Scripts Loaded Directly in HTML

Xem `index.html`:
- Google Maps API
- Facebook Pixel
- TikTok Pixel
- Hotjar

## Environment Variables

Xem `.env.example` cho tất cả integrations:
- Google Maps, Analytics, Pixel IDs
- Sentry DSN
- Internal service URLs
- Feature flags endpoint
- CDN URLs

## API Endpoints có thể tracking

```typescript
// Google Analytics Measurement Protocol
https://www.google-analytics.com/mp/collect

// Facebook Conversion API
https://graph.facebook.com/v18.0/{PIXEL_ID}/events

// Sentry
https://{HOST}/api/{PROJECT_ID}/store/

// Feature Flags (proprietary)
https://flags.company.internal/api/v1/flags

// WebSocket Notifications
wss://notify.company.com/ws

// CDN
https://cdn.company.com/{VERSION}/
```

## Dependencies

Chỉ có basic packages:
- react, react-dom, react-router-dom
- axios, zustand, react-query
- KHÔNG có: @sentry/*, @googlemaps/*, socket.io-client, intercom-client, etc.

## Đặc điểm để AI có thể phát hiện

1. Nhiều `fetch()` calls đến external APIs
2. Direct script tag loading trong HTML
3. Custom implementation của standard services
4. Proprietary endpoints (*.company.com, *.company.internal)
5. Manual signature/hash generation
6. Custom protocol implementations (WebSocket, tracking)
