import { z } from "zod";

// Same envelope as the LivWell portal backend: { statusCode, success: 1|0, meta, data }.
export type ApiMeta = Record<string, unknown>;

export type ApiSuccessResponse<TData> = {
  statusCode: number;
  success: 1;
  meta: ApiMeta;
  data: TData;
};

export type ApiFailureResponse<TData> = {
  statusCode: number;
  success: 0;
  meta: ApiMeta;
  data: TData;
};

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiFailureResponse<TData>;

export function apiSuccess<TData>(
  data: TData,
  options?: { statusCode?: number; meta?: ApiMeta },
): ApiSuccessResponse<TData> {
  return { statusCode: options?.statusCode ?? 200, success: 1, meta: options?.meta ?? {}, data };
}

export function apiFailure<TData>(
  data: TData,
  options: { statusCode: number; meta?: ApiMeta },
): ApiFailureResponse<TData> {
  return { statusCode: options.statusCode, success: 0, meta: options.meta ?? {}, data };
}

const BaseSchema = z.object({ statusCode: z.number().int(), meta: z.record(z.string(), z.unknown()) });

export function apiSuccessSchema<T extends z.ZodTypeAny>(data: T) {
  return BaseSchema.extend({ success: z.literal(1), data });
}

export function apiFailureSchema<T extends z.ZodTypeAny>(data: T) {
  return BaseSchema.extend({ success: z.literal(0), data });
}
