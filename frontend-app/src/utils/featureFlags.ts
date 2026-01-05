/**
 * Feature Flags Service - Custom Implementation
 * Direct API integration with proprietary feature flag service
 * NOT using LaunchDarkly, Split.io or any standard service
 */

interface FeatureFlag {
  key: string;
  enabled: boolean;
  value?: any;
  variant?: string;
}

interface FeatureFlagsResponse {
  flags: Record<string, FeatureFlag>;
  userId?: string;
  segments?: string[];
}

class FeatureFlagsClient {
  private endpoint: string;
  private apiKey: string;
  private flags: Map<string, FeatureFlag> = new Map();
  private userId?: string;
  private fetchInterval?: number;

  constructor() {
    this.endpoint = import.meta.env.VITE_FEATURE_FLAGS_URL || '';
    this.apiKey = import.meta.env.VITE_FEATURE_FLAGS_API_KEY || '';
  }

  /**
   * Initialize and fetch flags
   */
  async initialize(userId?: string, userAttributes?: Record<string, any>): Promise<void> {
    this.userId = userId;

    try {
      const response = await fetch(`${this.endpoint}/flags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({
          userId,
          userAttributes,
          context: {
            userAgent: navigator.userAgent,
            language: navigator.language,
            platform: navigator.platform,
            timestamp: Date.now(),
          },
        }),
      });

      const data: FeatureFlagsResponse = await response.json();
      
      // Store flags
      Object.entries(data.flags).forEach(([key, flag]) => {
        this.flags.set(key, flag);
      });

      // Set up auto-refresh (poll every 30 seconds)
      this.setupAutoRefresh();
    } catch (error) {
      console.error('Failed to fetch feature flags:', error);
      // Fall back to cached flags
      this.loadCachedFlags();
    }
  }

  /**
   * Check if feature is enabled
   */
  isEnabled(flagKey: string, defaultValue: boolean = false): boolean {
    const flag = this.flags.get(flagKey);
    return flag ? flag.enabled : defaultValue;
  }

  /**
   * Get flag value
   */
  getValue<T>(flagKey: string, defaultValue: T): T {
    const flag = this.flags.get(flagKey);
    return flag && flag.value !== undefined ? flag.value : defaultValue;
  }

  /**
   * Get flag variant
   */
  getVariant(flagKey: string, defaultVariant: string = 'control'): string {
    const flag = this.flags.get(flagKey);
    return flag && flag.variant ? flag.variant : defaultVariant;
  }

  /**
   * Track flag evaluation (for analytics)
   */
  private async trackEvaluation(flagKey: string, value: any): Promise<void> {
    try {
      await fetch(`${this.endpoint}/track`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({
          flagKey,
          value,
          userId: this.userId,
          timestamp: Date.now(),
        }),
      });
    } catch (error) {
      // Silently fail - don't disrupt user experience
    }
  }

  /**
   * Set up auto-refresh for flags
   */
  private setupAutoRefresh(): void {
    if (this.fetchInterval) {
      clearInterval(this.fetchInterval);
    }

    this.fetchInterval = window.setInterval(() => {
      this.refreshFlags();
    }, 30000); // 30 seconds
  }

  /**
   * Refresh flags from server
   */
  private async refreshFlags(): Promise<void> {
    try {
      const response = await fetch(`${this.endpoint}/flags`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': this.apiKey,
        },
        body: JSON.stringify({
          userId: this.userId,
          timestamp: Date.now(),
        }),
      });

      const data: FeatureFlagsResponse = await response.json();
      
      // Update flags
      Object.entries(data.flags).forEach(([key, flag]) => {
        this.flags.set(key, flag);
      });

      // Cache for offline use
      this.cacheFlags();
    } catch (error) {
      console.error('Failed to refresh feature flags:', error);
    }
  }

  /**
   * Cache flags in localStorage
   */
  private cacheFlags(): void {
    const flagsObj: Record<string, FeatureFlag> = {};
    this.flags.forEach((value, key) => {
      flagsObj[key] = value;
    });
    localStorage.setItem('feature_flags_cache', JSON.stringify(flagsObj));
  }

  /**
   * Load cached flags
   */
  private loadCachedFlags(): void {
    const cached = localStorage.getItem('feature_flags_cache');
    if (cached) {
      const flagsObj = JSON.parse(cached);
      Object.entries(flagsObj).forEach(([key, flag]) => {
        this.flags.set(key, flag as FeatureFlag);
      });
    }
  }

  /**
   * Clean up
   */
  destroy(): void {
    if (this.fetchInterval) {
      clearInterval(this.fetchInterval);
    }
  }
}

// Singleton instance
const featureFlags = new FeatureFlagsClient();

/**
 * Initialize feature flags
 */
export async function initializeFeatureFlags(userId?: string, userAttributes?: Record<string, any>): Promise<void> {
  await featureFlags.initialize(userId, userAttributes);
  console.log('Feature flags initialized');
}

/**
 * Check if feature is enabled
 */
export function isFeatureEnabled(flagKey: string, defaultValue: boolean = false): boolean {
  return featureFlags.isEnabled(flagKey, defaultValue);
}

/**
 * Get feature flag value
 */
export function getFeatureValue<T>(flagKey: string, defaultValue: T): T {
  return featureFlags.getValue(flagKey, defaultValue);
}

/**
 * Get feature flag variant (for A/B testing)
 */
export function getFeatureVariant(flagKey: string, defaultVariant: string = 'control'): string {
  return featureFlags.getVariant(flagKey, defaultVariant);
}

export default featureFlags;
