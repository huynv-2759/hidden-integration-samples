import axios, { AxiosInstance } from 'axios';

/**
 * Elasticsearch Integration WITHOUT official client
 * Direct REST API calls to Elasticsearch
 * Hidden knowledge: Not using @elastic/elasticsearch package
 */
export class ElasticsearchService {
  private host: string;
  private username: string;
  private password: string;
  private client: AxiosInstance;

  constructor() {
    this.host = process.env.ELASTICSEARCH_HOST || 'http://localhost:9200';
    this.username = process.env.ELASTICSEARCH_USERNAME || '';
    this.password = process.env.ELASTICSEARCH_PASSWORD || '';

    this.client = axios.create({
      baseURL: this.host,
      auth: {
        username: this.username,
        password: this.password,
      },
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Index a document directly via REST API
   */
  async indexDocument(index: string, id: string, document: any) {
    try {
      const response = await this.client.put(`/${index}/_doc/${id}`, document);
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Index Error:', error.response?.data);
      throw new Error(`Failed to index document: ${error.message}`);
    }
  }

  /**
   * Search documents using Elasticsearch Query DSL
   */
  async search(index: string, query: any) {
    try {
      const response = await this.client.post(`/${index}/_search`, {
        query: query,
      });
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Search Error:', error.response?.data);
      throw new Error(`Search failed: ${error.message}`);
    }
  }

  /**
   * Full-text search across multiple fields
   */
  async multiMatchSearch(index: string, searchText: string, fields: string[]) {
    const query = {
      multi_match: {
        query: searchText,
        fields: fields,
        type: 'best_fields',
        fuzziness: 'AUTO',
      },
    };

    return await this.search(index, query);
  }

  /**
   * Aggregation query
   */
  async aggregate(index: string, aggregations: any) {
    try {
      const response = await this.client.post(`/${index}/_search`, {
        size: 0,
        aggs: aggregations,
      });
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Aggregation Error:', error.response?.data);
      throw new Error(`Aggregation failed: ${error.message}`);
    }
  }

  /**
   * Bulk indexing
   */
  async bulkIndex(operations: any[]) {
    const body = operations
      .map(op => {
        const action = { index: { _index: op.index, _id: op.id } };
        return JSON.stringify(action) + '\n' + JSON.stringify(op.document) + '\n';
      })
      .join('');

    try {
      const response = await this.client.post('/_bulk', body, {
        headers: {
          'Content-Type': 'application/x-ndjson',
        },
      });
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Bulk Error:', error.response?.data);
      throw new Error(`Bulk operation failed: ${error.message}`);
    }
  }

  /**
   * Delete document
   */
  async deleteDocument(index: string, id: string) {
    try {
      const response = await this.client.delete(`/${index}/_doc/${id}`);
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Delete Error:', error.response?.data);
      throw new Error(`Delete failed: ${error.message}`);
    }
  }

  /**
   * Create index with mapping
   */
  async createIndex(index: string, mappings: any, settings?: any) {
    try {
      const body: any = { mappings };
      if (settings) {
        body.settings = settings;
      }

      const response = await this.client.put(`/${index}`, body);
      return response.data;
    } catch (error: any) {
      console.error('Elasticsearch Create Index Error:', error.response?.data);
      throw new Error(`Create index failed: ${error.message}`);
    }
  }
}
