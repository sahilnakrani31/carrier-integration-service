import { z } from 'zod';

/**
 * Normalized domain models for shipping operations.
 */

export const AddressSchema = z.object({
  name: z.string().optional(),
  company: z.string().optional(),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional(),
  city: z.string().min(1),
  stateProvinceCode: z.string().length(2),
  postalCode: z.string().min(3),
  countryCode: z.string().length(2),
  email: z.string().email().optional(),
  phone: z.string().optional(),
});

export type Address = z.infer<typeof AddressSchema>;

export const PackageSchema = z.object({
  weight: z.object({
    value: z.number().positive(),
    unit: z.enum(['LBS', 'KGS']),
  }),
  dimensions: z.object({
    length: z.number().positive(),
    width: z.number().positive(),
    height: z.number().positive(),
    unit: z.enum(['IN', 'CM']),
  }),
  description: z.string().optional(),
});

export type Package = z.infer<typeof PackageSchema>;

export const RateRequestSchema = z.object({
  origin: AddressSchema,
  destination: AddressSchema,
  packages: z.array(PackageSchema).min(1),
  serviceLevelCode: z.string().optional(),
  pickupDate: z.date().optional(),
});

export type RateRequest = z.infer<typeof RateRequestSchema>;

export interface RateQuote {
  carrierCode: string;
  serviceCode: string;
  serviceName: string;
  totalCharge: {
    amount: number;
    currency: string;
  };
  estimatedDeliveryDate?: Date;
  guaranteed?: boolean;
}

export interface RateResponse {
  quotes: RateQuote[];
}

export abstract class Carrier {
  abstract readonly code: string;
  abstract readonly name: string;

  constructor(protected config: Record<string, any>) {}

  abstract getRates(request: RateRequest): Promise<RateResponse>;
}

export interface ShippingOperation<TRequest, TResponse> {
  execute(request: TRequest): Promise<TResponse>;
}
