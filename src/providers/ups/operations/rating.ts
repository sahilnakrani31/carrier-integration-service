import axios from 'axios';
import { 
  Address, 
  Package, 
  RateQuote, 
  RateRequest, 
  RateResponse, 
  RateRequestSchema,
  ShippingOperation 
} from '../../../domain/types.js';
import { ProviderError, RateLimitError, TimeoutError, ValidationError } from '../../../infrastructure/errors.js';
import { OAuthManager } from '../../../infrastructure/oauth-manager.js';
import { UPSRatingResponseSchema } from '../schemas.js';

export class UPSRatingOperation implements ShippingOperation<RateRequest, RateResponse> {
  constructor(
    private readonly baseUrl: string,
    private readonly oauthManager: OAuthManager
  ) {}

  async execute(request: RateRequest): Promise<RateResponse> {
    this.validateRequest(request);

    const token = await this.oauthManager.getToken();
    const upsRequest = this.mapToUPSRequest(request);

    try {
      const response = await axios.post(
        `${this.baseUrl}/api/rating/v1/Shop`,
        upsRequest,
        {
          timeout: 10000, // 10s timeout
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            transId: `trans-${Date.now()}`,
            transactionSrc: 'cybership-integration',
          },
        }
      );

      const parsedResponse = UPSRatingResponseSchema.safeParse(response.data);
      if (!parsedResponse.success) {
        throw new ProviderError(
          'UPS',
          'Received malformed response from UPS API',
          502,
          parsedResponse.error.format()
        );
      }

      return this.mapFromUPSResponse(parsedResponse.data);
    } catch (error: any) {
      if (error instanceof ProviderError) throw error;
      if (error instanceof ValidationError) throw error;

      if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        throw new TimeoutError('Request to UPS API timed out');
      }

      const status = error.response?.status || 500;
      const data = error.response?.data;
      const message = data?.response?.errors?.[0]?.message || error.message;

      if (status === 429) {
        throw new RateLimitError('UPS API rate limit exceeded', data);
      }

      throw new ProviderError('UPS', message, status, data);
    }
  }

  private validateRequest(request: RateRequest): void {
    const result = RateRequestSchema.safeParse(request);
    if (!result.success) {
      throw new ValidationError('Invalid rate request', result.error.format());
    }
  }

  private mapToUPSRequest(request: RateRequest) {
    return {
      RateRequest: {
        Request: { RequestOption: 'Shop' },
        Shipment: {
          Shipper: this.mapAddress(request.origin),
          ShipTo: this.mapAddress(request.destination),
          Package: request.packages.map(p => this.mapPackage(p)),
          ...(request.serviceLevelCode && {
            Service: { Code: request.serviceLevelCode }
          }),
        },
      },
    };
  }

  private mapAddress(address: Address) {
    return {
      Name: address.name || address.company || 'Unknown',
      Address: {
        AddressLine: [address.addressLine1, address.addressLine2].filter(Boolean),
        City: address.city,
        StateProvinceCode: address.stateProvinceCode,
        PostalCode: address.postalCode,
        CountryCode: address.countryCode,
      },
    };
  }

  private mapPackage(pkg: Package) {
    return {
      PackagingType: { Code: '02', Description: 'Package' },
      Dimensions: {
        UnitOfMeasurement: { Code: pkg.dimensions.unit === 'IN' ? 'IN' : 'CM' },
        Length: pkg.dimensions.length.toString(),
        Width: pkg.dimensions.width.toString(),
        Height: pkg.dimensions.height.toString(),
      },
      PackageWeight: {
        UnitOfMeasurement: { Code: pkg.weight.unit === 'LBS' ? 'LBS' : 'KGS' },
        Weight: pkg.weight.value.toString(),
      },
    };
  }

  private mapFromUPSResponse(response: any): RateResponse {
    const ratedShipments = Array.isArray(response.RateResponse.RatedShipment)
      ? response.RateResponse.RatedShipment
      : [response.RateResponse.RatedShipment];

    const quotes: RateQuote[] = ratedShipments.map((rs: any) => ({
      carrierCode: 'UPS',
      serviceCode: rs.Service.Code,
      serviceName: this.getServiceName(rs.Service.Code),
      totalCharge: {
        amount: parseFloat(rs.TotalCharges.MonetaryValue),
        currency: rs.TotalCharges.CurrencyCode,
      },
      guaranteed: !!rs.GuaranteedDelivery,
    }));

    return { quotes };
  }

  private getServiceName(code: string): string {
    const services: Record<string, string> = {
      '01': 'UPS Next Day Air',
      '02': 'UPS Second Day Air',
      '03': 'UPS Ground',
      '07': 'UPS Express',
      '08': 'UPS Expedited',
      '11': 'UPS Standard',
      '12': 'UPS Three-Day Select',
      '13': 'UPS Next Day Air Saver',
      '14': 'UPS Next Day Air Early',
      '54': 'UPS Express Plus',
      '65': 'UPS Saver',
    };
    return services[code] || `UPS Service ${code}`;
  }
}
