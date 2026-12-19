import { API_URL } from "../lib/config";
import { getSession } from "./session";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

interface Options {
  method?: string;
  body?: unknown;
  auth?: boolean;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;

  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const session = getSession();
  if (auth && session) headers.Authorization = `Bearer ${session.token}`;

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    // fetch only throws when the request never reached the server
    throw new ApiError(
      "Could not reach the server. Check your connection and try again.",
      0,
    );
  }

  const data: unknown = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message =
      res.status === 400
        ? "Please check the details you entered."
        : ((data as { error?: string }).error ?? "Something went wrong.");
    throw new ApiError(message, res.status);
  }

  return data as T;
}
