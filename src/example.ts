import dotenv from 'dotenv';
import { UPSCarrier } from './providers/ups/ups-carrier.js';
import { RateRequest } from './domain/types.js';

dotenv.config();

async function main() {
  const ups = new UPSCarrier({
    clientId: process.env.UPS_CLIENT_ID || 'dummy_id',
    clientSecret: process.env.UPS_CLIENT_SECRET || 'dummy_secret',
    baseUrl: process.env.UPS_BASE_URL || 'https://wwwcie.ups.com',
  });

  const request: RateRequest = {
    origin: {
      addressLine1: '55 Glenlake Pkwy NE',
      city: 'Atlanta',
      stateProvinceCode: 'GA',
      postalCode: '30328',
      countryCode: 'US',
    },
    destination: {
      addressLine1: '10001 W Van Buren St',
      city: 'Tolleson',
      stateProvinceCode: 'AZ',
      postalCode: '85353',
      countryCode: 'US',
    },
    packages: [
      {
        weight: { value: 5, unit: 'LBS' },
        dimensions: { length: 10, width: 7, height: 5, unit: 'IN' },
      },
    ],
  };

  console.log(`\n--- Fetching rates for UPS ---\n`);

  try {
    const response = await ups.getRates(request);
    console.log(`Found ${response.quotes.length} quotes:\n`);
    response.quotes.forEach(quote => {
      console.log(`${quote.serviceName}: ${quote.totalCharge.amount} ${quote.totalCharge.currency}`);
    });
  } catch (error: any) {
    console.error('Error fetching rates:', error.message);
    process.exit(1);
  }
}

main().catch(console.error);
