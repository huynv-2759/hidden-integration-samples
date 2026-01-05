/**
 * Sentry Error Tracking - Custom Implementation
 * NOT using @sentry/browser or @sentry/react packages
 * Direct REST API integration with Sentry
 */

interface SentryEvent {
  message?: string;
  exception?: {
    values: Array<{
      type: string;
      value: string;
      stacktrace?: {
        frames: any[];
      };
    }>;
  };
  level: 'error' | 'warning' | 'info' | 'debug';
  platform: string;
  timestamp: number;
  environment: string;
  release?: string;
  user?: {
    id?: string;
    email?: string;
    username?: string;
  };
  tags?: Record<string, string>;
  extra?: Record<string, any>;
}

class SentryClient {
  private dsn: string;
  private projectId: string = '';
  private publicKey: string = '';
  private endpoint: string = '';
  private environment: string;
  private release: string;

  constructor() {
    this.dsn = import.meta.env.VITE_SENTRY_DSN || '';
    this.environment = import.meta.env.VITE_ENV || 'development';
    this.release = import.meta.env.VITE_ASSET_VERSION || 'unknown';

    // Parse DSN manually
    if (this.dsn) {
      const match = this.dsn.match(/https:\/\/(.+)@(.+)\/(.+)/);
      if (match) {
        this.publicKey = match[1];
        const host = match[2];
        this.projectId = match[3];
        this.endpoint = `https://${host}/api/${this.projectId}/store/`;
      }
    }
  }

  /**
   * Capture error manually
   */
  async captureError(error: Error, extra?: Record<string, any>): Promise<void> {
    const event: SentryEvent = {
      exception: {
        values: [
          {
            type: error.name,
            value: error.message,
            stacktrace: this.parseStackTrace(error.stack || ''),
          },
        ],
      },
      level: 'error',
      platform: 'javascript',
      timestamp: Date.now() / 1000,
      environment: this.environment,
      release: this.release,
      extra,
    };

    await this.sendEvent(event);
  }

  /**
   * Capture message
   */
  async captureMessage(message: string, level: 'error' | 'warning' | 'info' | 'debug' = 'info'): Promise<void> {
    const event: SentryEvent = {
      message,
      level,
      platform: 'javascript',
      timestamp: Date.now() / 1000,
      environment: this.environment,
      release: this.release,
    };

    await this.sendEvent(event);
  }

  /**
   * Set user context
   */
  setUser(user: { id: string; email?: string; username?: string }): void {
    // Store in memory or localStorage
    localStorage.setItem('sentry_user', JSON.stringify(user));
  }

  /**
   * Parse stack trace into Sentry format
   */
  private parseStackTrace(stack: string): { frames: any[] } {
    const frames = stack.split('\n').slice(1).map(line => {
      const match = line.match(/at (.+) \((.+):(\d+):(\d+)\)/);
      if (match) {
        return {
          function: match[1],
          filename: match[2],
          lineno: parseInt(match[3]),
          colno: parseInt(match[4]),
        };
      }
      return null;
    }).filter(Boolean);

    return { frames: frames.reverse() };
  }

  /**
   * Send event to Sentry API
   */
  private async sendEvent(event: SentryEvent): Promise<void> {
    if (!this.endpoint) {
      console.warn('Sentry not configured');
      return;
    }

    // Add user context if available
    const userJson = localStorage.getItem('sentry_user');
    if (userJson) {
      event.user = JSON.parse(userJson);
    }

    const headers = {
      'Content-Type': 'application/json',
      'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${this.publicKey}, sentry_client=custom-js/1.0.0`,
    };

    try {
      await fetch(this.endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(event),
      });
    } catch (error) {
      console.error('Failed to send to Sentry:', error);
    }
  }

  /**
   * Set up global error handlers
   */
  setupGlobalHandlers(): void {
    // Catch unhandled errors
    window.addEventListener('error', (event) => {
      this.captureError(event.error, {
        type: 'window.onerror',
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
    });

    // Catch unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      const error = event.reason instanceof Error ? event.reason : new Error(String(event.reason));
      this.captureError(error, {
        type: 'unhandledrejection',
      });
    });
  }
}

// Singleton instance
const sentry = new SentryClient();

/**
 * Initialize Sentry
 */
export function initializeSentry(): void {
  sentry.setupGlobalHandlers();
  console.log('Sentry initialized');
}

/**
 * Capture error
 */
export function captureError(error: Error, extra?: Record<string, any>): void {
  sentry.captureError(error, extra);
}

/**
 * Capture message
 */
export function captureMessage(message: string, level: 'error' | 'warning' | 'info' | 'debug' = 'info'): void {
  sentry.captureMessage(message, level);
}

/**
 * Set user context
 */
export function setUser(user: { id: string; email?: string; username?: string }): void {
  sentry.setUser(user);
}

export default sentry;
