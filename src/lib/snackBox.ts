import type {
  SnackBoxRequest,
  SnackBoxResponse,
} from "@/types/snackBox";

export const SNACK_BOX_ROUTE = "/run-snack-box";

const DEFAULT_API_BASE_URL = "http://localhost:8000";

const sanitizeBaseUrl = (baseUrl: string) =>
  baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;

const apiBaseUrl = sanitizeBaseUrl(
  import.meta.env.VITE_SNACKBOX_API ?? DEFAULT_API_BASE_URL,
);

export const runSnackBoxSimulation = async (
  payload: SnackBoxRequest,
): Promise<SnackBoxResponse> => {
  try {
    const response = await fetch(`${apiBaseUrl}${SNACK_BOX_ROUTE}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      const message =
        (errorBody && (errorBody.detail ?? errorBody.message)) ||
        `Request failed with status ${response.status}`;
      throw new Error(String(message));
    }

    return (await response.json()) as SnackBoxResponse;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error("Unexpected error while contacting the snack box service.");
  }
};
