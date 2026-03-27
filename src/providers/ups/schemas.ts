import { z } from 'zod';

export const UPSAlertSchema = z.object({
  Code: z.string(),
  Description: z.string(),
});

export const UPSChargeSchema = z.object({
  CurrencyCode: z.string(),
  MonetaryValue: z.string(),
});

export const UPSServiceSchema = z.object({
  Code: z.string(),
  Description: z.string().optional(),
});

export const UPSRatedShipmentSchema = z.object({
  Service: UPSServiceSchema,
  TotalCharges: UPSChargeSchema,
  GuaranteedDelivery: z.object({
    BusinessDaysInTransit: z.string().optional(),
    DeliveryByTime: z.string().optional(),
  }).optional(),
});

export const UPSRatingResponseSchema = z.object({
  RateResponse: z.object({
    Response: z.object({
      ResponseStatus: z.object({
        Code: z.string(),
        Description: z.string(),
      }),
      Alert: z.union([UPSAlertSchema, z.array(UPSAlertSchema)]).optional(),
    }),
    RatedShipment: z.union([UPSRatedShipmentSchema, z.array(UPSRatedShipmentSchema)]),
  }),
});

export type UPSRatingResponse = z.infer<typeof UPSRatingResponseSchema>;
