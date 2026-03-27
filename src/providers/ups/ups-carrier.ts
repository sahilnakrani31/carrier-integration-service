import { Carrier, RateRequest, RateResponse } from '../../domain/types.js';
import { OAuthManager } from '../../infrastructure/oauth-manager.js';
import { UPSRatingOperation } from './operations/rating.js';

export interface UPSConfig {
  clientId: string;
  clientSecret: string;
  baseUrl: string;
}

export class UPSCarrier extends Carrier {
  readonly code = 'UPS';
  readonly name = 'United Parcel Service';

  private oauthManager: OAuthManager;
  private ratingOperation: UPSRatingOperation;

  constructor(config: UPSConfig) {
    super(config);
    this.oauthManager = new OAuthManager(
      config.clientId,
      config.clientSecret,
      `${config.baseUrl}/security/v1/oauth/token`
    );
    this.ratingOperation = new UPSRatingOperation(config.baseUrl, this.oauthManager);
  }

  async getRates(request: RateRequest): Promise<RateResponse> {
    return this.ratingOperation.execute(request);
  }
}
