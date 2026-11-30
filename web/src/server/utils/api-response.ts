import { NextResponse } from "next/server";

export interface StandardApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  errors?: any;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    [key: string]: any;
  };
}

export function successResponse<T>(
  data: T,
  meta?: StandardApiResponse<T>["meta"],
  status = 200
): NextResponse<StandardApiResponse<T>> {
  const body: StandardApiResponse<T> = {
    success: true,
    data,
  };
  if (meta) {
    body.meta = meta;
  }
  return NextResponse.json(body, { status });
}

export function errorResponse(
  message: string,
  status = 400,
  errors?: any
): NextResponse<StandardApiResponse> {
  const body: StandardApiResponse = {
    success: false,
    error: message,
  };
  if (errors) {
    body.errors = errors;
  }
  return NextResponse.json(body, { status });
}
