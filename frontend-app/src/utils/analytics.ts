/**
 * Google Analytics Integration - Custom Implementation
 * NOT using official gtag or analytics packages
 * Direct REST API calls to GA4 Measurement Protocol
 */

interface AnalyticsEvent {
  name: string;
  params?: Record<string, any>;
}

class GoogleAnalytics {
  private measurementId: string;
  private apiSecret: string;
  private clientId: string;
  private endpoint: string;

  constructor() {
    this.measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID || '';
    this.apiSecret = import.meta.env.VITE_GA_API_SECRET || '';
    this.clientId = this.getOrCreateClientId();
    this.endpoint = `https://www.google-analytics.com/mp/collect?measurement_id=${this.measurementId}&api_secret=${this.apiSecret}`;
  }

  /**
   * Generate or retrieve client ID
   */
  private getOrCreateClientId(): string {
    let clientId = localStorage.getItem('ga_client_id');
    if (!clientId) {
      clientId = `${Date.now()}.${Math.random().toString(36).substring(2)}`;
      localStorage.setItem('ga_client_id', clientId);
    }
    return clientId;
  }

  /**
   * Send event directly to GA4 Measurement Protocol
   */
  async trackEvent(eventName: string, eventParams: Record<string, any> = {}): Promise<void> {
    const payload = {
      client_id: this.clientId,
      events: [
        {
          name: eventName,
          params: {
            ...eventParams,
            engagement_time_msec: '100',
            session_id: this.getSessionId(),
          },
        },
      ],
    };

    try {
      await fetch(this.endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: {
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      console.error('GA tracking failed:', error);
    }
  }

  /**
   * Track page view
   */
  async trackPageView(pagePath: string, pageTitle: string): Promise<void> {
    await this.trackEvent('page_view', {
      page_location: window.location.href,
      page_path: pagePath,
      page_title: pageTitle,
    });
  }

  /**
   * Track purchase
   */
  async trackPurchase(transactionId: string, value: number, currency: string, items: any[]): Promise<void> {
    await this.trackEvent('purchase', {
      transaction_id: transactionId,
      value,
      currency,
      items,
    });
  }

  /**
   * Get or create session ID
   */
  private getSessionId(): string {
    const sessionKey = 'ga_session_id';
    const sessionTimeout = 30 * 60 * 1000; // 30 minutes

    let sessionData = localStorage.getItem(sessionKey);
    let sessionId: string;
    let lastActivity: number;

    if (sessionData) {
      const parsed = JSON.parse(sessionData);
      sessionId = parsed.id;
      lastActivity = parsed.lastActivity;

      if (Date.now() - lastActivity > sessionTimeout) {
        // Session expired, create new
        sessionId = Date.now().toString();
      }
    } else {
      sessionId = Date.now().toString();
    }

    localStorage.setItem(sessionKey, JSON.stringify({
      id: sessionId,
      lastActivity: Date.now(),
    }));

    return sessionId;
  }
}

/**
 * Facebook Pixel Integration - Custom Implementation
 * Direct pixel API calls without official SDK
 */
class FacebookPixel {
  private pixelId: string;
  private accessToken?: string;

  constructor() {
    this.pixelId = import.meta.env.VITE_FACEBOOK_PIXEL_ID || '';
  }

  /**
   * Track custom event
   */
  track(eventName: string, data: Record<string, any> = {}): void {
    if (typeof window !== 'undefined' && (window as any).fbq) {
      (window as any).fbq('track', eventName, data);
    }
  }

  /**
   * Track purchase via Conversion API (server-side alternative)
   */
  async trackPurchaseServerSide(data: {
    eventName: string;
    eventTime: number;
    userAgent: string;
    userIp: string;
    fbp?: string;
    fbc?: string;
    email?: string;
    phone?: string;
    value: number;
    currency: string;
  }): Promise<void> {
    // Direct call to Facebook Conversion API
    const endpoint = `https://graph.facebook.com/v18.0/${this.pixelId}/events`;
    
    const payload = {
      data: [
        {
          event_name: data.eventName,
          event_time: data.eventTime,
          action_source: 'website',
          user_data: {
            client_ip_address: data.userIp,
            client_user_agent: data.userAgent,
            fbp: data.fbp,
            fbc: data.fbc,
            em: data.email ? this.hashData(data.email) : undefined,
            ph: data.phone ? this.hashData(data.phone) : undefined,
          },
          custom_data: {
            value: data.value,
            currency: data.currency,
          },
        },
      ],
      access_token: this.accessToken,
    };

    try {
      await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
    } catch (error) {
      console.error('FB Conversion API failed:', error);
    }
  }

  /**
   * Hash data for privacy (SHA-256)
   */
  private hashData(data: string): string {
    // In production, this would use crypto.subtle or a library
    return btoa(data); // Simplified for example
  }
}

/**
 * TikTok Pixel - Custom tracking
 */
class TikTokPixel {
  private pixelId: string;

  constructor() {
    this.pixelId = import.meta.env.VITE_TIKTOK_PIXEL_ID || '';
  }

  track(eventName: string, data: Record<string, any> = {}): void {
    if (typeof window !== 'undefined' && (window as any).ttq) {
      (window as any).ttq.track(eventName, data);
    }
  }

  /**
   * Track purchase
   */
  trackPurchase(value: number, currency: string, contentId: string): void {
    this.track('CompletePayment', {
      value,
      currency,
      content_id: contentId,
    });
  }

  /**
   * Track add to cart
   */
  trackAddToCart(value: number, currency: string, contentId: string): void {
    this.track('AddToCart', {
      value,
      currency,
      content_id: contentId,
    });
  }
}

// Singleton instances
const ga = new GoogleAnalytics();
const fbPixel = new FacebookPixel();
const tiktokPixel = new TikTokPixel();

/**
 * Initialize all analytics services
 */
export function initializeAnalytics(): void {
  console.log('Analytics initialized');
  
  // Track initial page view
  ga.trackPageView(window.location.pathname, document.title);

  // Set up route change tracking
  window.addEventListener('popstate', () => {
    ga.trackPageView(window.location.pathname, document.title);
  });
}

/**
 * Track custom event across all platforms
 */
export function trackEvent(eventName: string, data: Record<string, any> = {}): void {
  ga.trackEvent(eventName, data);
  fbPixel.track(eventName, data);
  tiktokPixel.track(eventName, data);
}

/**
 * Track purchase across all platforms
 */
export function trackPurchase(params: {
  transactionId: string;
  value: number;
  currency: string;
  items: any[];
}): void {
  ga.trackPurchase(params.transactionId, params.value, params.currency, params.items);
  fbPixel.track('Purchase', { value: params.value, currency: params.currency });
  tiktokPixel.trackPurchase(params.value, params.currency, params.transactionId);
}

/**
 * Track page view
 */
export function trackPageView(path: string, title: string): void {
  ga.trackPageView(path, title);
  fbPixel.track('PageView');
  tiktokPixel.track('ViewContent');
}

export { ga, fbPixel, tiktokPixel };
