export type Stage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type ContactStatus = "lead" | "qualified" | "customer";
export type ActivityType = "note" | "call" | "email";

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  contact_count: number;
  open_deal_count: number;
  open_value: number;
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  status: ContactStatus;
  created_at: string;
  updated_at: string;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  main_contact_id: number | null;
  stage: Stage;
  value: number;
  probability: number;
  close_date: string | null;
  position: number;
  created_at: string;
  updated_at: string;
  expected_revenue: number;
  days_late: number;
  is_late: boolean;
  set_by_hand: boolean;
  organization_name: string | null;
  main_contact_name: string | null;
}

export interface Activity {
  id: number;
  type: ActivityType;
  description: string;
  occurred_at: string;
  follow_up_date: string | null;
  follow_up_done: boolean;
  deal_id: number;
  contact_id: number | null;
  contact_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface StageChange {
  id: number;
  deal_id: number;
  from_stage: Stage;
  to_stage: Stage;
  changed_at: string;
}

export interface TimelineEntry {
  kind: "activity" | "stage_change";
  activity?: Activity & { deal_name?: string };
  stage_change?: StageChange & { deal_name?: string };
  at: string;
}

export interface Meta {
  stages: { stage: Stage; probability: number }[];
  today: string;
}

export interface Dashboard {
  today: string;
  period: string;
  period_start: string;
  period_end: string;
  won: {
    revenue_won: number;
    deals_won: number;
    deals_lost: number;
    win_rate: number | null;
    start: string;
    end: string;
  };
  won_chart: {
    type: "line" | "bar";
    points: { week_start?: string; month?: string; value: number }[];
  };
  open: {
    open_pipeline: number;
    open_deal_count: number;
    expected_revenue: number;
    late_count: number;
  };
  funnel: {
    stage: Stage;
    count: number;
    usual_probability: number;
    value: number;
    expected_revenue: number;
    share: number;
  }[];
  recent_activity: TimelineEntry[];
  follow_ups: {
    id: number;
    description: string;
    follow_up_date: string;
    days: number;
    overdue: boolean;
    today: boolean;
    deal_id: number;
    deal_name: string;
    contact_id: number | null;
    contact_name: string | null;
  }[];
}
