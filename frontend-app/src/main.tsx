import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Initialize analytics and tracking services
import { initializeAnalytics } from './utils/analytics';
import { initializeSentry } from './utils/sentry';
import { initializeIntercom } from './utils/intercom';
import { initializeFeatureFlags } from './utils/featureFlags';

// Initialize services on app startup
initializeAnalytics();
initializeSentry();
initializeIntercom();
initializeFeatureFlags();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
