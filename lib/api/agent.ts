import { ApiResponse } from "@/lib/types/auth";
import {
  AgentDashboardContent,
  AgentRegistrationData,
} from "@/lib/types/agent";

export async function registerAgent(
  payload: AgentRegistrationData,
): Promise<ApiResponse<null>> {
  try {
    const res = await fetch("/api/proxy/agent/register", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => null);
    if (!data) {
      return {
        success: false,
        message: "Failed to create agent account. Please try again.",
        content: null,
        code: res.status || 500,
      };
    }

    return data as ApiResponse<null>;
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Failed to create agent account",
      content: null,
      code: 500,
    };
  }
}

export async function getAgentDashboard(): Promise<
  ApiResponse<AgentDashboardContent>
> {
  try {
    const res = await fetch("/api/proxy/agent", {
      method: "GET",
      headers: { Accept: "application/json" },
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json().catch(() => null);
    if (!data) {
      return {
        success: false,
        message: "Failed to retrieve agent information",
        content: null,
        code: res.status || 500,
      };
    }

    return data as ApiResponse<AgentDashboardContent>;
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.message || "An error occurred while retrieving agent information!",
      content: null,
      code: 500,
    };
  }
}
