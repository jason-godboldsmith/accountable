import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import type { Contact, Deal, Organization } from "../api/types";

export function useMeta() {
  return useQuery({ queryKey: ["meta"], queryFn: api.meta });
}

export function useOrganizations() {
  return useQuery({ queryKey: ["organizations"], queryFn: api.organizations.list });
}

export function useOrganization(id: number | undefined) {
  return useQuery({
    queryKey: ["organizations", id],
    queryFn: () => api.organizations.get(id as number),
    enabled: id !== undefined,
  });
}

export function useContacts(status?: string) {
  return useQuery({
    queryKey: ["contacts", status ?? "all"],
    queryFn: () => api.contacts.list(status),
  });
}

export function useContact(id: number | undefined) {
  return useQuery({
    queryKey: ["contacts", id],
    queryFn: () => api.contacts.get(id as number),
    enabled: id !== undefined,
  });
}

export function useDeals(stage?: string) {
  return useQuery({ queryKey: ["deals", stage ?? "all"], queryFn: () => api.deals.list(stage) });
}

export function useDeal(id: number | undefined) {
  return useQuery({
    queryKey: ["deals", id],
    queryFn: () => api.deals.get(id as number),
    enabled: id !== undefined,
  });
}

export function useDealTimeline(id: number | undefined) {
  return useQuery({
    queryKey: ["deal-timeline", id],
    queryFn: () => api.deals.timeline(id as number),
    enabled: id !== undefined,
  });
}

export function useContactTimeline(id: number | undefined) {
  return useQuery({
    queryKey: ["contact-timeline", id],
    queryFn: () => api.contacts.timeline(id as number),
    enabled: id !== undefined,
  });
}

export function useDashboard(period = "qtd", followUps = "week") {
  return useQuery({
    queryKey: ["dashboard", period, followUps],
    queryFn: () => api.dashboard(period, followUps),
  });
}

export type { Contact, Deal, Organization };
