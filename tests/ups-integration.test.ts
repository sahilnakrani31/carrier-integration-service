import { describe, it, expect, beforeEach, vi, type Mocked } from 'vitest';
import axios from 'axios';
import { UPSCarrier } from '../src/providers/ups/ups-carrier.js';
import { RateRequest } from '../src/domain/types.js';
import { AuthenticationError, ProviderError, ValidationError } from '../src/infrastructure/errors.js';

vi.mock('axios');
const mockedAxios = axios as Mocked<typeof axios>;

describe('UPS Integration Tests', () => {
  const config = {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    baseUrl: 'https://test-ups.com',
  };

  let carrier: UPSCarrier;

  beforeEach(() => {
    vi.resetAllMocks();
    carrier = new UPSCarrier(config);
  });

  const sampleRequest: RateRequest = {
    origin: {
      addressLine1: '123 Shipper St',
      city: 'Atlanta',
      stateProvinceCode: 'GA',
      postalCode: '30328',
      countryCode: 'US',
    },
    destination: {
      addressLine1: '456 Receiver Ave',
      city: 'New York',
      stateProvinceCode: 'NY',
      postalCode: '10001',
      countryCode: 'US',
    },
    packages: [
      {
        weight: { value: 10, unit: 'LBS' },
        dimensions: { length: 12, width: 12, height: 12, unit: 'IN' },
      },
    ],
  };

  const mockTokenResponse = {
    data: {
      access_token: 'valid-token',
      token_type: 'Bearer',
      expires_in: 3600,
    },
  };

  const mockRateResponse = {
    data: {
      RateResponse: {
        Response: {
          ResponseStatus: { Code: '1', Description: 'Success' },
        },
        RatedShipment: [
          {
            Service: { Code: '03', Description: 'Ground' },
            TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '15.50' },
            GuaranteedDelivery: { BusinessDaysInTransit: '3' },
          },
          {
            Service: { Code: '01', Description: 'Next Day Air' },
            TotalCharges: { CurrencyCode: 'USD', MonetaryValue: '45.00' },
          },
        ],
      },
    },
  };

  it('should successfully fetch rates and normalize them', async () => {
    mockedAxios.post.mockResolvedValueOnce(mockTokenResponse);
    mockedAxios.post.mockResolvedValueOnce(mockRateResponse);

    const result = await carrier.getRates(sampleRequest);

    expect(result.quotes).toHaveLength(2);
    expect(result.quotes[0]).toEqual({
      carrierCode: 'UPS',
      serviceCode: '03',
      serviceName: 'UPS Ground',
      totalCharge: { amount: 15.5, currency: 'USD' },
      guaranteed: true,
    });
  });

  it('should reuse cached oauth token', async () => {
    mockedAxios.post.mockResolvedValueOnce(mockTokenResponse);
    mockedAxios.post.mockResolvedValue(mockRateResponse);

    await carrier.getRates(sampleRequest);
    await carrier.getRates(sampleRequest);

    expect(mockedAxios.post).toHaveBeenCalledTimes(3); 
  });

  it('should handle authentication failures gracefully', async () => {
    mockedAxios.post.mockRejectedValueOnce({
      response: { status: 401, data: { message: 'Invalid credentials' } },
      message: 'Request failed with status code 401',
    });

    await expect(carrier.getRates(sampleRequest)).rejects.toThrow(AuthenticationError);
  });

  it('should handle UPS API errors structuredly', async () => {
    mockedAxios.post.mockResolvedValueOnce(mockTokenResponse);
    mockedAxios.post.mockRejectedValueOnce({
      response: { 
        status: 400, 
        data: { 
          response: { 
            errors: [{ code: '110002', message: 'The maximum number of packages has been exceeded.' }] 
          } 
        } 
      },
    });

    await expect(carrier.getRates(sampleRequest)).rejects.toThrow(ProviderError);
  });

  it('should throw error on malformed response', async () => {
    mockedAxios.post.mockResolvedValueOnce(mockTokenResponse);
    mockedAxios.post.mockResolvedValueOnce({
      data: { something: 'unexpected' }
    });

    const promise = carrier.getRates(sampleRequest);
    await expect(promise).rejects.toThrow(ProviderError);
  });

  it('should throw ValidationError on invalid input', async () => {
    const invalidRequest = { ...sampleRequest, origin: { ...sampleRequest.origin, stateProvinceCode: 'TOO_LONG' } };
    // @ts-ignore
    await expect(carrier.getRates(invalidRequest)).rejects.toThrow(ValidationError);
  });
});
