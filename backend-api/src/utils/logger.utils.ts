// Custom logging utilities from internal GitHub repo
// NOT from NPM - proprietary implementation
// This bypasses winston/bunyan and uses custom format

import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const appendFile = promisify(fs.appendFile);
const mkdir = promisify(fs.mkdir);

/**
 * Custom structured logger
 * From internal repo: github.com/company-internal/structured-logger
 */
export class StructuredLogger {
  private serviceName: string;
  private environment: string;
  private logPath: string;

  constructor(serviceName: string) {
    this.serviceName = serviceName;
    this.environment = process.env.NODE_ENV || 'development';
    this.logPath = process.env.LOG_PATH || '/var/log/payments';
  }

  /**
   * Custom log format used internally
   * Format: timestamp|level|service|traceId|message|metadata
   */
  private formatLog(level: string, message: string, metadata: any = {}): string {
    const timestamp = new Date().toISOString();
    const traceId = metadata.traceId || this.generateTraceId();
    
    const logEntry = {
      '@timestamp': timestamp,
      level,
      service: this.serviceName,
      environment: this.environment,
      traceId,
      message,
      ...metadata,
    };

    // Custom JSON format with specific field order
    return JSON.stringify(logEntry, [
      '@timestamp',
      'level',
      'service',
      'environment',
      'traceId',
      'message',
      'userId',
      'transactionId',
      'amount',
      'duration',
      'statusCode',
      'error',
      'stack',
    ]) + '\n';
  }

  /**
   * Generate trace ID in custom format
   */
  private generateTraceId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}`;
  }

  /**
   * Write log to file and console
   */
  private async writeLog(level: string, message: string, metadata: any = {}): Promise<void> {
    const formattedLog = this.formatLog(level, message, metadata);
    
    // Console output with colors
    const colors: any = {
      error: '\x1b[31m',
      warn: '\x1b[33m',
      info: '\x1b[36m',
      debug: '\x1b[90m',
    };
    console.log(`${colors[level] || ''}${formattedLog}\x1b[0m`);

    // Write to file in production
    if (this.environment === 'production') {
      try {
        const logFile = path.join(
          this.logPath,
          `${this.serviceName}-${new Date().toISOString().split('T')[0]}.log`
        );
        await mkdir(this.logPath, { recursive: true });
        await appendFile(logFile, formattedLog);
      } catch (error) {
        console.error('Failed to write log to file:', error);
      }
    }

    // Send to external logging service (custom protocol)
    if (process.env.LOG_COLLECTOR_URL) {
      this.sendToCollector(formattedLog).catch(err => {
        console.error('Failed to send log to collector:', err);
      });
    }
  }

  /**
   * Send log to custom log collector
   * Uses proprietary protocol, not standard syslog
   */
  private async sendToCollector(logEntry: string): Promise<void> {
    const axios = require('axios');
    try {
      await axios.post(process.env.LOG_COLLECTOR_URL, {
        logs: [logEntry],
        service: this.serviceName,
        apiKey: process.env.LOG_COLLECTOR_API_KEY,
      }, {
        timeout: 1000,
        headers: {
          'X-Log-Version': '2.0',
          'Content-Type': 'application/json',
        },
      });
    } catch (error) {
      // Silently fail - don't disrupt application
    }
  }

  async error(message: string, error?: Error, metadata: any = {}): Promise<void> {
    const errorMetadata = error ? {
      error: error.message,
      stack: error.stack,
      code: (error as any).code,
    } : {};
    
    await this.writeLog('error', message, { ...metadata, ...errorMetadata });
  }

  async warn(message: string, metadata: any = {}): Promise<void> {
    await this.writeLog('warn', message, metadata);
  }

  async info(message: string, metadata: any = {}): Promise<void> {
    await this.writeLog('info', message, metadata);
  }

  async debug(message: string, metadata: any = {}): Promise<void> {
    if (this.environment !== 'production') {
      await this.writeLog('debug', message, metadata);
    }
  }

  /**
   * Log transaction event (custom format for payment events)
   */
  async logTransaction(event: {
    type: 'initiated' | 'processing' | 'completed' | 'failed';
    transactionId: string;
    userId: string;
    amount: number;
    currency: string;
    paymentMethod: string;
    metadata?: any;
  }): Promise<void> {
    await this.writeLog('info', `Transaction ${event.type}`, {
      eventType: 'transaction',
      ...event,
    });
  }

  /**
   * Log API call (for monitoring external integrations)
   */
  async logApiCall(params: {
    service: string;
    endpoint: string;
    method: string;
    statusCode: number;
    duration: number;
    error?: string;
  }): Promise<void> {
    const level = params.statusCode >= 500 ? 'error' : params.statusCode >= 400 ? 'warn' : 'info';
    await this.writeLog(level, `API call to ${params.service}`, {
      eventType: 'api_call',
      ...params,
    });
  }
}

/**
 * Performance monitoring utilities
 * Custom implementation for tracking response times
 */
export class PerformanceMonitor {
  private metrics: Map<string, number[]> = new Map();

  /**
   * Track operation timing
   */
  startTimer(operationName: string): () => void {
    const start = Date.now();
    return () => {
      const duration = Date.now() - start;
      this.recordMetric(operationName, duration);
    };
  }

  /**
   * Record metric value
   */
  private recordMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    
    const values = this.metrics.get(name)!;
    values.push(value);
    
    // Keep only last 1000 values
    if (values.length > 1000) {
      values.shift();
    }
  }

  /**
   * Get statistics for metric
   */
  getStats(name: string): {
    count: number;
    min: number;
    max: number;
    avg: number;
    p50: number;
    p95: number;
    p99: number;
  } | null {
    const values = this.metrics.get(name);
    if (!values || values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    const count = sorted.length;
    
    return {
      count,
      min: sorted[0],
      max: sorted[count - 1],
      avg: sorted.reduce((a, b) => a + b, 0) / count,
      p50: sorted[Math.floor(count * 0.5)],
      p95: sorted[Math.floor(count * 0.95)],
      p99: sorted[Math.floor(count * 0.99)],
    };
  }

  /**
   * Export metrics in custom format for monitoring system
   */
  exportMetrics(): string {
    const timestamp = Date.now();
    const metrics: any[] = [];

    this.metrics.forEach((values, name) => {
      const stats = this.getStats(name);
      if (stats) {
        metrics.push({
          name,
          timestamp,
          ...stats,
        });
      }
    });

    return JSON.stringify({ metrics, timestamp });
  }
}
