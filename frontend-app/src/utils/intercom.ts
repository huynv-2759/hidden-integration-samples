/**
 * Intercom Chat Integration - Custom Implementation
 * NOT using official intercom package
 * Direct JavaScript API integration
 */

interface IntercomSettings {
  app_id: string;
  user_id?: string;
  email?: string;
  name?: string;
  created_at?: number;
  custom_attributes?: Record<string, any>;
}

class IntercomClient {
  private appId: string;
  private loaded: boolean = false;

  constructor() {
    this.appId = import.meta.env.VITE_INTERCOM_APP_ID || '';
  }

  /**
   * Load Intercom script dynamically
   */
  load(): void {
    if (this.loaded || !this.appId) return;

    const w = window as any;
    const ic = w.Intercom;
    
    if (typeof ic === 'function') {
      ic('reattach_activator');
      ic('update', { app_id: this.appId });
    } else {
      const d = document;
      const i: any = function() {
        i.c(arguments);
      };
      i.q = [];
      i.c = function(args: any) {
        i.q.push(args);
      };
      w.Intercom = i;

      const appId = this.appId;
      const l = function() {
        const s = d.createElement('script');
        s.type = 'text/javascript';
        s.async = true;
        s.src = `https://widget.intercom.io/widget/${appId}`;
        const x = d.getElementsByTagName('script')[0];
        x.parentNode!.insertBefore(s, x);
      };

      if (document.readyState === 'complete') {
        l();
      } else if (w.attachEvent) {
        w.attachEvent('onload', l);
      } else {
        w.addEventListener('load', l, false);
      }
    }

    this.loaded = true;
  }

  /**
   * Boot Intercom with user data
   */
  boot(settings: IntercomSettings): void {
    if (!this.loaded) this.load();

    const w = window as any;
    if (w.Intercom) {
      w.Intercom('boot', {
        ...settings,
        app_id: this.appId,
      });
    }
  }

  /**
   * Update user data
   */
  update(data: Partial<IntercomSettings>): void {
    const w = window as any;
    if (w.Intercom) {
      w.Intercom('update', data);
    }
  }

  /**
   * Show messenger
   */
  show(): void {
    const w = window as any;
    if (w.Intercom) {
      w.Intercom('show');
    }
  }

  /**
   * Hide messenger
   */
  hide(): void {
    const w = window as any;
    if (w.Intercom) {
      w.Intercom('hide');
    }
  }

  /**
   * Track custom event
   */
  trackEvent(eventName: string, metadata?: Record<string, any>): void {
    const w = window as any;
    if (w.Intercom) {
      w.Intercom('trackEvent', eventName, metadata);
    }
  }

  /**
   * Show new message
   */
  showNewMessage(message?: string): void {
    const w = window as any;
    if (w.Intercom) {
      if (message) {
        w.Intercom('showNewMessage', message);
      } else {
        w.Intercom('showNewMessage');
      }
    }
  }

  /**
   * Shutdown Intercom
   */
  shutdown(): void {
    const w = window as any;
    if (w.Intercom) {
      w.Intercom('shutdown');
    }
  }
}

// Singleton instance
const intercom = new IntercomClient();

/**
 * Initialize Intercom
 */
export function initializeIntercom(): void {
  intercom.load();
  
  // Boot with anonymous user initially
  intercom.boot({
    app_id: import.meta.env.VITE_INTERCOM_APP_ID || '',
  });

  console.log('Intercom initialized');
}

/**
 * Identify user in Intercom
 */
export function identifyUser(user: {
  id: string;
  email: string;
  name: string;
  customAttributes?: Record<string, any>;
}): void {
  intercom.update({
    user_id: user.id,
    email: user.email,
    name: user.name,
    custom_attributes: user.customAttributes,
  });
}

/**
 * Track event in Intercom
 */
export function trackIntercomEvent(eventName: string, metadata?: Record<string, any>): void {
  intercom.trackEvent(eventName, metadata);
}

/**
 * Show Intercom messenger
 */
export function showIntercom(): void {
  intercom.show();
}

/**
 * Hide Intercom messenger
 */
export function hideIntercom(): void {
  intercom.hide();
}

export default intercom;
