/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_GA_MEASUREMENT_ID: string;
  readonly VITE_GA_API_SECRET: string;
  readonly VITE_FACEBOOK_PIXEL_ID: string;
  readonly VITE_TIKTOK_PIXEL_ID: string;
  readonly VITE_CDN_URL: string;
  readonly VITE_ASSET_VERSION: string;
  readonly VITE_FEATURE_FLAGS_URL: string;
  readonly VITE_FEATURE_FLAGS_API_KEY: string;
  readonly VITE_INTERCOM_APP_ID: string;
  readonly VITE_GOOGLE_MAPS_API_KEY: string;
  readonly VITE_NOTIFICATION_WS: string;
  readonly VITE_TURNSTILE_SITE_KEY: string;
  readonly VITE_SENTRY_DSN: string;
  readonly VITE_ENV: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
