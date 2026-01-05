/**
 * Custom WebSocket client for real-time notifications
 * NOT using socket.io-client or any standard library
 * Direct WebSocket implementation with custom protocol
 */

interface WebSocketMessage {
  type: string;
  payload: any;
  timestamp: number;
  messageId: string;
}

interface NotificationHandler {
  (notification: any): void;
}

class NotificationClient {
  private ws: WebSocket | null = null;
  private url: string;
  private reconnectInterval: number = 5000;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 10;
  private handlers: Map<string, NotificationHandler[]> = new Map();
  private heartbeatInterval?: number;
  private userId?: string;
  private authToken?: string;

  constructor() {
    this.url = import.meta.env.VITE_NOTIFICATION_WS || 'wss://notify.company.com/ws';
  }

  /**
   * Connect to WebSocket server
   */
  connect(userId: string, authToken: string): void {
    this.userId = userId;
    this.authToken = authToken;

    try {
      // Create WebSocket connection with custom subprotocol
      this.ws = new WebSocket(this.url, ['notification-v2']);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.reconnectAttempts = 0;
        
        // Send authentication message
        this.sendMessage({
          type: 'auth',
          payload: {
            userId: this.userId,
            token: this.authToken,
          },
          timestamp: Date.now(),
          messageId: this.generateMessageId(),
        });

        // Start heartbeat
        this.startHeartbeat();
      };

      this.ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(message);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket disconnected');
        this.stopHeartbeat();
        this.attemptReconnect();
      };
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.attemptReconnect();
    }
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Send message through WebSocket
   */
  private sendMessage(message: WebSocketMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  /**
   * Handle incoming message
   */
  private handleMessage(message: WebSocketMessage): void {
    switch (message.type) {
      case 'notification':
        this.emitNotification(message.payload);
        break;
      
      case 'pong':
        // Heartbeat response
        break;
      
      case 'auth_success':
        console.log('WebSocket authenticated');
        break;
      
      case 'auth_failed':
        console.error('WebSocket authentication failed');
        this.disconnect();
        break;
      
      case 'error':
        console.error('WebSocket error:', message.payload);
        break;
      
      default:
        console.warn('Unknown message type:', message.type);
    }
  }

  /**
   * Emit notification to handlers
   */
  private emitNotification(notification: any): void {
    const handlers = this.handlers.get(notification.type) || [];
    handlers.forEach(handler => {
      try {
        handler(notification);
      } catch (error) {
        console.error('Notification handler error:', error);
      }
    });

    // Also emit to wildcard handlers
    const wildcardHandlers = this.handlers.get('*') || [];
    wildcardHandlers.forEach(handler => {
      try {
        handler(notification);
      } catch (error) {
        console.error('Wildcard handler error:', error);
      }
    });
  }

  /**
   * Subscribe to notification type
   */
  on(notificationType: string, handler: NotificationHandler): void {
    if (!this.handlers.has(notificationType)) {
      this.handlers.set(notificationType, []);
    }
    this.handlers.get(notificationType)!.push(handler);
  }

  /**
   * Unsubscribe from notification type
   */
  off(notificationType: string, handler: NotificationHandler): void {
    const handlers = this.handlers.get(notificationType);
    if (handlers) {
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Start heartbeat to keep connection alive
   */
  private startHeartbeat(): void {
    this.heartbeatInterval = window.setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.sendMessage({
          type: 'ping',
          payload: {},
          timestamp: Date.now(),
          messageId: this.generateMessageId(),
        });
      }
    }, 30000); // 30 seconds
  }

  /**
   * Stop heartbeat
   */
  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = undefined;
    }
  }

  /**
   * Attempt to reconnect
   */
  private attemptReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnect attempts reached');
      return;
    }

    this.reconnectAttempts++;
    console.log(`Reconnecting in ${this.reconnectInterval}ms (attempt ${this.reconnectAttempts})`);

    setTimeout(() => {
      if (this.userId && this.authToken) {
        this.connect(this.userId, this.authToken);
      }
    }, this.reconnectInterval);
  }

  /**
   * Generate unique message ID
   */
  private generateMessageId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  }

  /**
   * Send custom message
   */
  send(type: string, payload: any): void {
    this.sendMessage({
      type,
      payload,
      timestamp: Date.now(),
      messageId: this.generateMessageId(),
    });
  }
}

// Singleton instance
const notificationClient = new NotificationClient();

/**
 * Connect to notification service
 */
export function connectNotifications(userId: string, authToken: string): void {
  notificationClient.connect(userId, authToken);
}

/**
 * Disconnect from notification service
 */
export function disconnectNotifications(): void {
  notificationClient.disconnect();
}

/**
 * Subscribe to notifications
 */
export function onNotification(type: string, handler: NotificationHandler): void {
  notificationClient.on(type, handler);
}

/**
 * Unsubscribe from notifications
 */
export function offNotification(type: string, handler: NotificationHandler): void {
  notificationClient.off(type, handler);
}

/**
 * Send custom message
 */
export function sendMessage(type: string, payload: any): void {
  notificationClient.send(type, payload);
}

export default notificationClient;
