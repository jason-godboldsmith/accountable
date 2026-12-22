import type {
  Activity,
  Contact,
  Deal,
  Dashboard,
  Meta,
  Organization,
  StageChange,
  TimelineEntry,
} from "./types";

const BASE = import.meta.env.VITE_API_BASE ?? "/api";

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (typeof body?.detail === "string") message = body.detail;
      else if (body?.detail) message = JSON.stringify(body.detail);
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const api = {
  meta: () => request<Meta>("/meta"),

  organizations: {
    list: () => request<Organization[]>("/organizations"),
    get: (id: number) =>
      request<Organization & { contacts: Contact[]; deals: Deal[] }>(`/organizations/${id}`),
    create: (body: Partial<Organization> & { name: string }) =>
      request<Organization>("/organizations", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: Partial<Organization>) =>
      request<Organization>(`/organizations/${id}`, {
        method: "PATCH",
        body: JSON.stringify(body),
      }),
    remove: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: unknown }>(`/organizations/${id}`, {
        method: "DELETE",
      }),
    deletePreview: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: Record<string, number> }>(
        `/organizations/${id}/delete-preview`
      ),
  },

  contacts: {
    list: (status?: string) => request<Contact[]>(`/contacts${status ? `?status=${status}` : ""}`),
    get: (id: number) =>
      request<Contact & { organization?: { id: number; name: string } | null; deals: Deal[] }>(
        `/contacts/${id}`
      ),
    create: (body: Partial<Contact> & { name: string }) =>
      request<Contact>("/contacts", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: Partial<Contact>) =>
      request<Contact>(`/contacts/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: unknown }>(`/contacts/${id}`, {
        method: "DELETE",
      }),
    deletePreview: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: Record<string, number> }>(
        `/contacts/${id}/delete-preview`
      ),
    timeline: (id: number) => request<TimelineEntry[]>(`/contacts/${id}/timeline`),
  },

  deals: {
    list: (stage?: string) => request<Deal[]>(`/deals${stage ? `?stage=${stage}` : ""}`),
    get: (id: number) =>
      request<Deal & { activities: Activity[]; stage_changes: StageChange[] }>(`/deals/${id}`),
    create: (body: Partial<Deal> & { name: string; value: number }) =>
      request<Deal>("/deals", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: Partial<Deal>) =>
      request<Deal>(`/deals/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    move: (id: number, stage: string, index: number) =>
      request<Deal>(`/deals/${id}/move`, {
        method: "POST",
        body: JSON.stringify({ stage, index }),
      }),
    remove: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: unknown }>(`/deals/${id}`, {
        method: "DELETE",
      }),
    deletePreview: (id: number) =>
      request<{ kept: string[]; deleted: string[]; counts: Record<string, number> }>(
        `/deals/${id}/delete-preview`
      ),
    timeline: (id: number) => request<TimelineEntry[]>(`/deals/${id}/timeline`),
  },

  activities: {
    create: (body: Partial<Activity> & { description: string; deal_id: number }) =>
      request<Activity>("/activities", { method: "POST", body: JSON.stringify(body) }),
    update: (id: number, body: Partial<Activity>) =>
      request<Activity>(`/activities/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    remove: (id: number) =>
      request<{ deleted: string[]; counts: unknown }>(`/activities/${id}`, { method: "DELETE" }),
    setDone: (id: number, done: boolean) =>
      request<Activity>(`/activities/${id}/done`, {
        method: "POST",
        body: JSON.stringify({ done }),
      }),
  },

  dashboard: (period = "qtd", followUps = "week") =>
    request<Dashboard>(`/dashboard?period=${period}&follow_ups=${followUps}`),
};
