import axios, { AxiosInstance } from 'axios';

/**
 * Analytics Services - Direct API integrations
 * Not using official SDKs for Mixpanel, Segment, etc.
 */

/**
 * Mixpanel Analytics - Custom implementation
 */
export class MixpanelService {
  private token: string;
  private client: AxiosInstance;

  constructor() {
    this.token = process.env.MIXPANEL_TOKEN || '';
    this.client = axios.create({
      baseURL: 'https://api.mixpanel.com',
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Track event to Mixpanel via HTTP API
   */
  async trackEvent(distinctId: string, eventName: string, properties: any = {}) {
    const eventData = {
      event: eventName,
      properties: {
        ...properties,
        token: this.token,
        distinct_id: distinctId,
        time: Date.now(),
      },
    };

    const encodedData = Buffer.from(JSON.stringify(eventData)).toString('base64');

    try {
      const response = await this.client.get('/track', {
        params: { data: encodedData },
      });
      return response.data;
    } catch (error: any) {
      console.error('Mixpanel Track Error:', error.response?.data);
      throw new Error(`Mixpanel tracking failed: ${error.message}`);
    }
  }

  /**
   * Set user profile properties
   */
  async setUserProfile(distinctId: string, properties: any) {
    const profileData = {
      $token: this.token,
      $distinct_id: distinctId,
      $set: properties,
    };

    const encodedData = Buffer.from(JSON.stringify(profileData)).toString('base64');

    try {
      const response = await this.client.get('/engage', {
        params: { data: encodedData },
      });
      return response.data;
    } catch (error: any) {
      console.error('Mixpanel Profile Error:', error.response?.data);
      throw new Error(`Mixpanel profile update failed: ${error.message}`);
    }
  }

  /**
   * Increment user property
   */
  async incrementProperty(distinctId: string, property: string, value: number = 1) {
    const profileData = {
      $token: this.token,
      $distinct_id: distinctId,
      $add: { [property]: value },
    };

    const encodedData = Buffer.from(JSON.stringify(profileData)).toString('base64');

    try {
      const response = await this.client.get('/engage', {
        params: { data: encodedData },
      });
      return response.data;
    } catch (error: any) {
      console.error('Mixpanel Increment Error:', error.response?.data);
      throw new Error(`Mixpanel increment failed: ${error.message}`);
    }
  }
}

/**
 * Segment Analytics - Direct HTTP API
 */
export class SegmentService {
  private writeKey: string;
  private client: AxiosInstance;

  constructor() {
    this.writeKey = process.env.SEGMENT_WRITE_KEY || '';
    const auth = Buffer.from(`${this.writeKey}:`).toString('base64');

    this.client = axios.create({
      baseURL: 'https://api.segment.io/v1',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Track event to Segment
   */
  async track(userId: string, event: string, properties: any = {}, context: any = {}) {
    const data = {
      userId,
      event,
      properties,
      context,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await this.client.post('/track', data);
      return response.data;
    } catch (error: any) {
      console.error('Segment Track Error:', error.response?.data);
      throw new Error(`Segment tracking failed: ${error.message}`);
    }
  }

  /**
   * Identify user
   */
  async identify(userId: string, traits: any = {}) {
    const data = {
      userId,
      traits,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await this.client.post('/identify', data);
      return response.data;
    } catch (error: any) {
      console.error('Segment Identify Error:', error.response?.data);
      throw new Error(`Segment identify failed: ${error.message}`);
    }
  }

  /**
   * Track page view
   */
  async page(userId: string, name: string, properties: any = {}) {
    const data = {
      userId,
      name,
      properties,
      timestamp: new Date().toISOString(),
    };

    try {
      const response = await this.client.post('/page', data);
      return response.data;
    } catch (error: any) {
      console.error('Segment Page Error:', error.response?.data);
      throw new Error(`Segment page tracking failed: ${error.message}`);
    }
  }

  /**
   * Batch events
   */
  async batch(events: any[]) {
    const data = { batch: events };

    try {
      const response = await this.client.post('/batch', data);
      return response.data;
    } catch (error: any) {
      console.error('Segment Batch Error:', error.response?.data);
      throw new Error(`Segment batch failed: ${error.message}`);
    }
  }
}
