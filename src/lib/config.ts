// Where the API lives. Set VITE_API_URL when you deploy; this default is for local development.
export const API_URL: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:4000";
