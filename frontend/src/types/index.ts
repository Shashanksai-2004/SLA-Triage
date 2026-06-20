export interface Ticket {
  id: string;
  ticket_id: string;
  ticket_text: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  customer_type: 'Free' | 'Standard' | 'Premium' | 'Enterprise';
  customer_email: string | null;
  category: string | null;
  assigned_team: string | null;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  sla_breached: boolean;
  created_at: string;
  updated_at: string | null;
  resolved_at: string | null;
  resolution_hours: number | null;
  prediction?: Prediction | null;
}

export interface Prediction {
  id: string;
  ticket_id: string;
  predicted_category: string;
  recommended_team: string;
  sla_breach_probability: number;
  predicted_resolution_hours: number;
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  model_version: string;
  processing_time_ms: number | null;
}

export interface PredictRequest {
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  customer_type: 'Free' | 'Standard' | 'Premium' | 'Enterprise';
  ticket_text: string;
  category?: string | null;
}

export interface PredictResponse {
  predicted_category: string;
  recommended_team: string;
  sla_breach_probability: number;
  predicted_resolution_hours: number;
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  model_version: string;
  processing_time_ms: number | null;
}

export interface AnalyticsSummary {
  total_tickets: number;
  open_tickets: number;
  closed_tickets: number;
  in_progress_tickets: number;
  sla_breaches: number;
  sla_breach_rate: number;
  avg_resolution_hours: number | null;
  tickets_today: number;
  high_risk_tickets: number;
}

export interface TeamPerformance {
  assigned_team: string;
  total_tickets: number;
  resolved_tickets: number;
  sla_breach_rate: number;
  avg_resolution_hours: number;
}

export interface CategoryStats {
  category: string;
  total_tickets: number;
  sla_breach_rate: number;
  avg_resolution_hours: number;
}

export interface VolumeTrend {
  date: string;
  count: number;
  sla_breached: number;
}

export interface PriorityDistribution {
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  count: number;
}

export interface HourlyVolume {
  hour: number;
  count: number;
}
