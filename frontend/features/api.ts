export type Row = Record<string, string | number | null | boolean>;
export type Session = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; name: string; role: string };
};
export type Result<T> = {
  data: T;
  meta?: { total: number; page: number; limit: number; area?: number };
};
export const endpoint =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4000/api/v1";
export class RequestFailure extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
export async function send<T>(
  path: string,
  token?: string,
  body?: unknown,
): Promise<Result<T>> {
  const result = await fetch(endpoint + path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (result.status === 204) return { data: null as T };
  const data = await result.json();
  if (!result.ok)
    throw new RequestFailure(
      data.error?.details?.[0]?.message ??
        data.error?.message ??
        "Request failed",
      result.status,
    );
  return data;
}
export const price = (cents: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(cents / 100);
