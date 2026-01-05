/**
 * Cloudflare Turnstile Integration - Custom Implementation
 * NOT using official Turnstile package
 * Direct JavaScript API integration
 */

interface TurnstileOptions {
  sitekey: string;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact';
  callback?: (token: string) => void;
  'error-callback'?: () => void;
  'expired-callback'?: () => void;
}

export class TurnstileClient {
  private siteKey: string;
  private loaded: boolean = false;

  constructor() {
    this.siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';
  }

  /**
   * Load Turnstile script
   */
  load(): Promise<void> {
    if (this.loaded) return Promise.resolve();

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        this.loaded = true;
        resolve();
      };
      
      script.onerror = () => {
        reject(new Error('Failed to load Turnstile'));
      };

      document.head.appendChild(script);
    });
  }

  /**
   * Render Turnstile widget
   */
  async render(
    container: HTMLElement | string,
    options: Partial<TurnstileOptions>
  ): Promise<string> {
    await this.load();

    const w = window as any;
    if (!w.turnstile) {
      throw new Error('Turnstile not loaded');
    }

    const widgetId = w.turnstile.render(container, {
      sitekey: this.siteKey,
      ...options,
    });

    return widgetId;
  }

  /**
   * Get response token
   */
  getResponse(widgetId?: string): string | null {
    const w = window as any;
    if (!w.turnstile) return null;
    
    return w.turnstile.getResponse(widgetId);
  }

  /**
   * Reset widget
   */
  reset(widgetId?: string): void {
    const w = window as any;
    if (w.turnstile) {
      w.turnstile.reset(widgetId);
    }
  }

  /**
   * Remove widget
   */
  remove(widgetId: string): void {
    const w = window as any;
    if (w.turnstile) {
      w.turnstile.remove(widgetId);
    }
  }
}

export const turnstile = new TurnstileClient();

/**
 * Device fingerprinting utility
 * Custom implementation for fraud detection
 */
export class DeviceFingerprint {
  /**
   * Generate device fingerprint
   */
  static async generate(): Promise<string> {
    const components: any[] = [];

    // Browser info
    components.push(navigator.userAgent);
    components.push(navigator.language);
    components.push(navigator.platform);
    components.push(navigator.hardwareConcurrency);
    components.push(screen.width + 'x' + screen.height);
    components.push(screen.colorDepth);
    components.push(new Date().getTimezoneOffset());

    // Canvas fingerprint
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Device Fingerprint', 2, 2);
      components.push(canvas.toDataURL());
    }

    // WebGL fingerprint
    const gl = canvas.getContext('webgl');
    if (gl) {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        components.push(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL));
        components.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
      }
    }

    // Audio fingerprint
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const analyser = audioContext.createAnalyser();
      const gainNode = audioContext.createGain();
      const scriptProcessor = audioContext.createScriptProcessor(4096, 1, 1);

      gainNode.gain.value = 0;
      oscillator.connect(analyser);
      analyser.connect(scriptProcessor);
      scriptProcessor.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.start(0);
      components.push(analyser.frequencyBinCount);
    } catch (e) {
      // Audio fingerprinting not available
    }

    // Plugins
    const plugins = Array.from(navigator.plugins || []).map(p => p.name).join(',');
    components.push(plugins);

    // Create hash from components
    const fingerprint = await this.hash(components.join('|||'));
    return fingerprint;
  }

  /**
   * Hash data using SubtleCrypto
   */
  private static async hash(data: string): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Get stored fingerprint or generate new one
   */
  static async getFingerprint(): Promise<string> {
    let fingerprint = localStorage.getItem('device_fingerprint');
    
    if (!fingerprint) {
      fingerprint = await this.generate();
      localStorage.setItem('device_fingerprint', fingerprint);
    }

    return fingerprint;
  }
}
