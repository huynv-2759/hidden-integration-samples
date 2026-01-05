/**
 * CDN Asset Manager - Custom Implementation
 * Manages asset loading from proprietary CDN
 * NOT using standard CDN libraries
 */

interface AssetManifest {
  version: string;
  assets: Record<string, {
    url: string;
    hash: string;
    size: number;
  }>;
}

class CDNClient {
  private baseUrl: string;
  private version: string;
  private manifest: AssetManifest | null = null;
  private cache: Map<string, any> = new Map();

  constructor() {
    this.baseUrl = import.meta.env.VITE_CDN_URL || 'https://cdn.company.com';
    this.version = import.meta.env.VITE_ASSET_VERSION || 'v2.3.1';
  }

  /**
   * Load asset manifest
   */
  async loadManifest(): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/${this.version}/manifest.json`);
      this.manifest = await response.json();
    } catch (error) {
      console.error('Failed to load CDN manifest:', error);
    }
  }

  /**
   * Get asset URL
   */
  getAssetUrl(assetPath: string): string {
    if (this.manifest && this.manifest.assets[assetPath]) {
      return this.manifest.assets[assetPath].url;
    }
    
    return `${this.baseUrl}/${this.version}/${assetPath}`;
  }

  /**
   * Preload asset
   */
  async preload(assetPath: string): Promise<void> {
    const url = this.getAssetUrl(assetPath);
    
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = url;
    
    if (assetPath.endsWith('.js')) {
      link.as = 'script';
    } else if (assetPath.endsWith('.css')) {
      link.as = 'style';
    } else if (assetPath.match(/\.(jpg|jpeg|png|gif|webp)$/)) {
      link.as = 'image';
    } else if (assetPath.match(/\.(woff|woff2|ttf|otf)$/)) {
      link.as = 'font';
      link.crossOrigin = 'anonymous';
    }
    
    document.head.appendChild(link);
  }

  /**
   * Load JSON data
   */
  async loadJson<T>(assetPath: string): Promise<T> {
    const cached = this.cache.get(assetPath);
    if (cached) return cached;

    const url = this.getAssetUrl(assetPath);
    const response = await fetch(url);
    const data = await response.json();
    
    this.cache.set(assetPath, data);
    return data;
  }

  /**
   * Load image
   */
  async loadImage(assetPath: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = this.getAssetUrl(assetPath);
    });
  }

  /**
   * Get optimized image URL with transformations
   */
  getOptimizedImageUrl(
    assetPath: string,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      format?: 'webp' | 'avif' | 'jpg' | 'png';
    } = {}
  ): string {
    const url = this.getAssetUrl(assetPath);
    const params = new URLSearchParams();

    if (options.width) params.append('w', options.width.toString());
    if (options.height) params.append('h', options.height.toString());
    if (options.quality) params.append('q', options.quality.toString());
    if (options.format) params.append('f', options.format);

    return params.toString() ? `${url}?${params.toString()}` : url;
  }
}

export const cdn = new CDNClient();

/**
 * Local storage with encryption
 * Custom implementation for sensitive data
 */
export class SecureStorage {
  private static encryptionKey: string = 'your-encryption-key-here';

  /**
   * Simple encryption (in production, use proper crypto)
   */
  private static encrypt(data: string): string {
    return btoa(data); // Simplified - use proper encryption in production
  }

  /**
   * Simple decryption
   */
  private static decrypt(data: string): string {
    return atob(data);
  }

  /**
   * Set item with encryption
   */
  static setItem(key: string, value: any): void {
    const serialized = JSON.stringify(value);
    const encrypted = this.encrypt(serialized);
    localStorage.setItem(key, encrypted);
  }

  /**
   * Get item with decryption
   */
  static getItem<T>(key: string): T | null {
    const encrypted = localStorage.getItem(key);
    if (!encrypted) return null;

    try {
      const decrypted = this.decrypt(encrypted);
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('Failed to decrypt item:', error);
      return null;
    }
  }

  /**
   * Remove item
   */
  static removeItem(key: string): void {
    localStorage.removeItem(key);
  }

  /**
   * Clear all
   */
  static clear(): void {
    localStorage.clear();
  }
}

/**
 * Performance monitoring
 */
export class PerformanceMonitor {
  private static marks: Map<string, number> = new Map();

  /**
   * Mark start of operation
   */
  static mark(name: string): void {
    this.marks.set(name, performance.now());
  }

  /**
   * Measure and log duration
   */
  static measure(name: string): number {
    const start = this.marks.get(name);
    if (!start) {
      console.warn(`No mark found for ${name}`);
      return 0;
    }

    const duration = performance.now() - start;
    this.marks.delete(name);

    // Send to analytics
    this.sendMetric(name, duration);

    return duration;
  }

  /**
   * Send metric to analytics
   */
  private static async sendMetric(name: string, duration: number): Promise<void> {
    try {
      await fetch(`${import.meta.env.VITE_API_URL}/api/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metric: name,
          value: duration,
          timestamp: Date.now(),
        }),
      });
    } catch (error) {
      // Silently fail
    }
  }

  /**
   * Get web vitals
   */
  static getWebVitals(): any {
    const navigation = performance.getEntriesByType('navigation')[0] as any;
    const paint = performance.getEntriesByType('paint');

    return {
      ttfb: navigation?.responseStart - navigation?.requestStart,
      fcp: paint.find((p: any) => p.name === 'first-contentful-paint')?.startTime,
      domContentLoaded: navigation?.domContentLoadedEventEnd - navigation?.domContentLoadedEventStart,
      loadComplete: navigation?.loadEventEnd - navigation?.loadEventStart,
    };
  }
}
