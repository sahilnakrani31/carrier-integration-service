import axios from 'axios';
import { AuthenticationError } from './errors.js';

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number; // seconds
}

interface CacheItem {
  token: string;
  expiresAt: number; // timestamp in ms
}

export class OAuthManager {
  private cache: Map<string, CacheItem> = new Map();

  constructor(
    private readonly clientId: string,
    private readonly clientSecret: string,
    private readonly tokenUrl: string
  ) {}

  async getToken(): Promise<string> {
    const cacheKey = `${this.clientId}:${this.tokenUrl}`;
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now() + 30000) {
      return cached.token;
    }

    return this.fetchNewToken(cacheKey);
  }

  private async fetchNewToken(cacheKey: string): Promise<string> {
    try {
      const basicAuth = Buffer.from(`${this.clientId}:${this.clientSecret}`).toString('base64');
      
      const response = await axios.post<TokenResponse>(
        this.tokenUrl,
        new URLSearchParams({ grant_type: 'client_credentials' }).toString(),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${basicAuth}`,
          },
        }
      );

      const { access_token, expires_in } = response.data;
      const expiresAt = Date.now() + expires_in * 1000;

      this.cache.set(cacheKey, { token: access_token, expiresAt });

      return access_token;
    } catch (error: any) {
      const status = error.response?.status;
      const data = error.response?.data;
      
      throw new AuthenticationError(
        `Failed to acquire OAuth token: ${error.message}`,
        { status, data }
      );
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}
