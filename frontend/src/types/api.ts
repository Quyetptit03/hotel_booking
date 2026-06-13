import { z } from "zod";

/** Mirrors the backend's {@code ApiResponse} envelope. */
export const apiResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.boolean(),
    code: z.number().int(),
    message: z.string(),
    data: dataSchema.nullable(),
    timestamp: z.string(),
  });

/** Mirrors the backend's {@code ErrorResponse} envelope. */
export const errorResponseSchema = z.object({
  success: z.literal(false),
  code: z.number().int(),
  error: z.string().optional(),
  message: z.string(),
  path: z.string().optional(),
  errors: z
    .array(
      z.object({
        field: z.string(),
        message: z.string(),
        rejectedValue: z.unknown().optional(),
      }),
    )
    .optional(),
  timestamp: z.string(),
});

export type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T | null;
  timestamp: string;
};

export type ErrorEnvelope = z.infer<typeof errorResponseSchema>;
