export type AppRole = "administrator" | "traffic_officer" | "finance_officer";

export type ProfileRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  invitation_profile_configured_at: string | null;
};

export type OffenderRow = {
  id: string;
  full_name: string;
  phone: string | null;
  address: string | null;
  driver_license_number: string | null;
  notes: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type VehicleRow = {
  id: string;
  registration_number: string;
  vehicle_type: string;
  make: string | null;
  model: string | null;
  colour: string | null;
  offender_id: string | null;
  notes: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type ViolationTypeRow = {
  id: string;
  name: string;
  description: string | null;
  fine_amount: number;
  is_active: boolean;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type TicketStatus = "unpaid" | "paid" | "cancelled";

export type PaymentMethod = "bank_transfer" | "pos" | "cash" | "other";

export type TicketRow = {
  id: string;
  ticket_reference: string;
  offender_id: string;
  vehicle_id: string;
  violation_type_id: string;
  violation_name_snapshot: string;
  fine_amount_snapshot: number;
  road_id: string | null;
  occurred_at: string;
  description: string;
  status: TicketStatus;
  issuing_officer_id: string;
  issued_at: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  cancelled_at: string | null;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type TicketDisplayRow = {
  id: string;
  ticket_reference: string;
  offender_id: string;
  offender_name: string;
  offender_driver_license_number: string | null;
  vehicle_id: string;
  vehicle_registration_number: string;
  vehicle_type: string;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_colour: string | null;
  violation_type_id: string;
  violation_name_snapshot: string;
  fine_amount_snapshot: number;
  road_id: string | null;
  road_name: string | null;
  road_code: string | null;
  road_area: string | null;
  occurred_at: string;
  description: string;
  status: TicketStatus;
  issuing_officer_id: string;
  issuing_officer_name: string;
  issued_at: string;
  cancellation_reason: string | null;
  cancelled_by: string | null;
  cancelled_by_name: string | null;
  cancelled_at: string | null;
  total_count: number;
};

export type PaymentRow = {
  id: string;
  payment_reference: string;
  receipt_reference: string;
  ticket_id: string;
  amount: number;
  method: PaymentMethod;
  transaction_reference: string | null;
  recorded_by: string;
  paid_at: string;
  created_at: string;
};

export type PaymentDisplayRow = {
  id: string;
  payment_reference: string;
  receipt_reference: string;
  ticket_id: string;
  ticket_reference: string;
  offender_name: string;
  offender_driver_license_number: string | null;
  vehicle_registration_number: string;
  vehicle_type: string;
  vehicle_make: string | null;
  vehicle_model: string | null;
  violation_name_snapshot: string;
  fine_amount_snapshot: number;
  amount: number;
  method: PaymentMethod;
  transaction_reference: string | null;
  recorded_by: string;
  recorder_name: string;
  paid_at: string;
  ticket_status: TicketStatus;
  total_count: number;
};

export type ActiveTicketViolationOption = Pick<ViolationTypeRow, "id" | "name" | "description" | "fine_amount">;

export type ActivityLogRow = {
  id: string;
  actor_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  occurred_at: string;
};

export type TrafficObservationReportRow = {
  id: string; road_id: string; road_code: string; road_name: string; area: string; condition: TrafficCondition;
  description: string | null; reporting_officer_id: string; reporting_officer_name: string; submitted_at: string;
  validity_minutes: number; expires_at: string; freshness_status: TrafficReportCalculatedFreshnessStatus; is_demo: boolean; total_count: number;
};

export type TicketReportRow = {
  id: string; ticket_reference: string; violation_type_id: string; violation_name_snapshot: string; fine_amount_snapshot: number;
  offender_name: string; vehicle_registration_number: string; road_name: string | null; issuing_officer_id: string;
  issuing_officer_name: string; issued_at: string; occurred_at: string; status: TicketStatus; total_count: number;
};

export type PaymentReportRow = {
  id: string; payment_reference: string; receipt_reference: string; ticket_id: string; ticket_reference: string;
  violation_name_snapshot: string; amount: number; method: PaymentMethod; recorded_by: string; recorder_name: string;
  paid_at: string; ticket_status: TicketStatus; total_count: number;
};

export type ActivityLogReportRow = ActivityLogRow & {
  actor_name: string; actor_role: AppRole; total_count: number;
};

export type ReportBreakdownRow = { group_type: string; group_label: string; period_date: string | null; record_count: number; amount: number };
export type CongestedRoadReportRow = { road_id: string; road_code: string; road_name: string; heavy_or_blocked_reports: number; latest_report_at: string | null };
export type ReportFilterOption = { option_kind: string; option_id: string; option_label: string };

export type RoadRow = {
  id: string;
  road_code: string;
  name: string;
  area: string;
  description: string | null;
  road_type: string | null;
  latitude: number;
  longitude: number;
  is_active: boolean;
  created_by: string;
  updated_by: string;
  created_at: string;
  updated_at: string;
};

export type TrafficCondition = "free_flowing" | "moderate" | "heavy" | "blocked";

export type TrafficReportFreshnessStatus =
  | "fresh"
  | "becoming_outdated"
  | "expired"
  | "unknown";

export type TrafficReportCalculatedFreshnessStatus = Exclude<TrafficReportFreshnessStatus, "unknown">;

export type TrafficReportRow = {
  id: string;
  road_id: string;
  condition: TrafficCondition;
  submitted_at: string;
  validity_minutes: number;
  expires_at: string;
  reporting_officer_id: string;
  description: string | null;
  is_demo: boolean;
};

export type TrafficReportSummaryRow = Pick<
  TrafficReportRow,
  "id" | "road_id" | "condition" | "submitted_at" | "reporting_officer_id" | "description" | "is_demo"
>;

export type RoadConditionStatusRow = Omit<
  RoadRow,
  "created_by" | "updated_by" | "created_at" | "updated_at"
> & {
  current_condition: TrafficCondition | "unknown";
  latest_report_at: string | null;
  latest_reporter_id: string | null;
  is_demo: boolean;
  current_report_id: string | null;
  current_report_at: string | null;
  current_reporter_id: string | null;
  current_is_demo: boolean;
  freshness_status: TrafficReportFreshnessStatus;
  latest_report_freshness: TrafficReportFreshnessStatus;
  next_transition_at: string | null;
  evaluated_at: string;
};

export type TrafficReportFreshnessRow = TrafficReportRow & {
  evaluated_at: string;
  freshness_status: TrafficReportCalculatedFreshnessStatus;
  next_transition_at: string | null;
};

export type TrafficSettingsRow = {
  setting_id: number;
  default_validity_minutes: number;
  backfill_cutoff_at: string;
};

export type TrafficIncidentType =
  | "accident"
  | "vehicle_breakdown"
  | "road_obstruction"
  | "road_closure"
  | "other_traffic_disruption";

export type TrafficIncidentStatus = "active" | "resolved";

export type TrafficIncidentRow = {
  id: string;
  road_id: string;
  road_code: string;
  road_name: string;
  incident_type: TrafficIncidentType;
  description: string;
  reporting_officer_id: string;
  reporting_officer_name: string;
  reported_at: string;
  status: TrafficIncidentStatus;
  resolved_at: string | null;
  resolved_by: string | null;
  resolved_by_name: string | null;
  resolution_notes: string | null;
  evidence_paths: string[];
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: ProfileRow;
        Insert: {
          id: string;
          full_name: string;
          email: string;
          phone?: string | null;
          role?: AppRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
          invitation_profile_configured_at?: string | null;
        };
        Update: Partial<ProfileRow>;
        Relationships: [];
      };
      offenders: {
        Row: OffenderRow;
        Insert: {
          full_name: string;
          phone?: string | null;
          address?: string | null;
          driver_license_number?: string | null;
          notes?: string | null;
        };
        Update: Partial<Pick<OffenderRow, "full_name" | "phone" | "address" | "driver_license_number" | "notes">>;
        Relationships: [];
      };
      vehicles: {
        Row: VehicleRow;
        Insert: {
          registration_number: string;
          vehicle_type: string;
          make?: string | null;
          model?: string | null;
          colour?: string | null;
          offender_id?: string | null;
          notes?: string | null;
        };
        Update: Partial<Pick<VehicleRow, "registration_number" | "vehicle_type" | "make" | "model" | "colour" | "offender_id" | "notes">>;
        Relationships: [
          {
            foreignKeyName: "vehicles_offender_id_fkey";
            columns: ["offender_id"];
            isOneToOne: false;
            referencedRelation: "offenders";
            referencedColumns: ["id"];
          },
        ];
      };
      violation_types: {
        Row: ViolationTypeRow;
        Insert: {
          name: string;
          description?: string | null;
          fine_amount: number;
        };
        Update: Partial<Pick<ViolationTypeRow, "name" | "description" | "fine_amount" | "is_active">>;
        Relationships: [];
      };
      tickets: {
        Row: TicketRow;
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "tickets_offender_id_fkey";
            columns: ["offender_id"];
            isOneToOne: false;
            referencedRelation: "offenders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tickets_vehicle_id_fkey";
            columns: ["vehicle_id"];
            isOneToOne: false;
            referencedRelation: "vehicles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tickets_violation_type_id_fkey";
            columns: ["violation_type_id"];
            isOneToOne: false;
            referencedRelation: "violation_types";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tickets_road_id_fkey";
            columns: ["road_id"];
            isOneToOne: false;
            referencedRelation: "roads";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: PaymentRow;
        Insert: never;
        Update: never;
        Relationships: [
          {
            foreignKeyName: "payments_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: true;
            referencedRelation: "tickets";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_logs: {
        Row: ActivityLogRow;
        Insert: never;
        Update: never;
        Relationships: [];
      };
      roads: {
        Row: RoadRow;
        Insert: {
          id?: string;
          road_code: string;
          name: string;
          area: string;
          description?: string | null;
          road_type?: string | null;
          latitude: number;
          longitude: number;
          is_active?: boolean;
          created_by?: string;
          updated_by?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<RoadRow>;
        Relationships: [];
      };
      traffic_reports: {
        Row: TrafficReportRow;
        Insert: {
          id?: string;
          road_id: string;
          condition: TrafficCondition;
          submitted_at?: string;
          validity_minutes: number;
          expires_at: string;
          reporting_officer_id: string;
          description?: string | null;
          is_demo?: boolean;
        };
        Update: Partial<TrafficReportRow>;
        Relationships: [];
      };
      traffic_settings: {
        Row: TrafficSettingsRow;
        Insert: {
          setting_id?: number;
          default_validity_minutes?: number;
          backfill_cutoff_at?: string;
        };
        Update: Partial<TrafficSettingsRow>;
        Relationships: [];
      };
      traffic_incidents: {
        Row: TrafficIncidentRow;
        Insert: Partial<TrafficIncidentRow> & Pick<TrafficIncidentRow, "road_id" | "road_code" | "road_name" | "incident_type" | "description" | "reporting_officer_id" | "reporting_officer_name" | "reported_at">;
        Update: Partial<TrafficIncidentRow>;
        Relationships: [];
      };
    };
    Views: {
      road_condition_status: {
        Row: RoadConditionStatusRow;
        Relationships: [];
      };
      traffic_report_freshness: {
        Row: TrafficReportFreshnessRow;
        Relationships: [];
      };
    };
    Functions: {
      is_active_administrator: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      has_active_profile: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_active_traffic_officer: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      submit_traffic_report: {
        Args: {
          p_condition: TrafficCondition;
          p_description?: string | null;
          p_road_id: string;
        };
        Returns: string;
      };
      set_default_traffic_validity: {
        Args: { p_validity_minutes: number };
        Returns: number;
      };
      traffic_report_freshness_at: {
        Args: {
          p_submitted_at: string;
          p_validity_minutes: number;
          p_expires_at: string;
          p_evaluated_at: string;
        };
        Returns: TrafficReportCalculatedFreshnessStatus;
      };
      create_traffic_incident: {
        Args: {
          p_road_id: string;
          p_incident_type: TrafficIncidentType;
          p_description: string;
        };
        Returns: string;
      };
      add_traffic_incident_evidence: {
        Args: { p_incident_id: string; p_evidence_paths: string[] };
        Returns: string[];
      };
      resolve_traffic_incident: {
        Args: { p_incident_id: string; p_resolution_notes?: string | null };
        Returns: string;
      };
      issue_traffic_ticket: {
        Args: {
          p_offender_id: string;
          p_vehicle_id: string;
          p_violation_type_id: string;
          p_road_id: string | null;
          p_occurred_at: string;
          p_description: string;
        };
        Returns: string;
      };
      cancel_traffic_ticket: {
        Args: { p_ticket_id: string; p_reason: string };
        Returns: undefined;
      };
      get_active_ticket_violations: {
        Args: { p_search?: string | null };
        Returns: ActiveTicketViolationOption[];
      };
      search_traffic_tickets: {
        Args: {
          p_search?: string | null;
          p_status?: TicketStatus | null;
          p_vehicle_id?: string | null;
          p_offender_id?: string | null;
          p_ticket_id?: string | null;
          p_page?: number;
          p_page_size?: number;
        };
        Returns: TicketDisplayRow[];
      };
      record_ticket_payment: {
        Args: {
          p_ticket_id: string;
          p_amount: string;
          p_method: PaymentMethod;
          p_transaction_reference?: string | null;
        };
        Returns: string;
      };
      search_ticket_payments: {
        Args: {
          p_search?: string | null;
          p_method?: PaymentMethod | null;
          p_payment_id?: string | null;
          p_page?: number;
          p_page_size?: number;
        };
        Returns: PaymentDisplayRow[];
      };
      get_payment_dashboard_total: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      search_traffic_observation_report: {
        Args: { p_start?: string | null; p_end?: string | null; p_road_id?: string | null; p_officer_id?: string | null; p_condition?: TrafficCondition | null; p_page?: number; p_page_size?: number };
        Returns: TrafficObservationReportRow[];
      };
      get_traffic_observation_report_summary: {
        Args: { p_start?: string | null; p_end?: string | null; p_road_id?: string | null; p_officer_id?: string | null; p_condition?: TrafficCondition | null };
        Returns: { total_reports: number; fresh_reports: number; becoming_outdated_reports: number; expired_reports: number; free_flowing_reports: number; moderate_reports: number; heavy_reports: number; blocked_reports: number; roads_with_reports: number }[];
      };
      search_ticket_report: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null; p_search?: string | null; p_page?: number; p_page_size?: number };
        Returns: TicketReportRow[];
      };
      get_ticket_report_summary: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null };
        Returns: { total_tickets: number; unpaid_tickets: number; paid_tickets: number; cancelled_tickets: number; fines_issued: number }[];
      };
      search_payment_report: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null; p_method?: PaymentMethod | null; p_page?: number; p_page_size?: number };
        Returns: PaymentReportRow[];
      };
      get_payment_report_summary: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_issuer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null; p_method?: PaymentMethod | null };
        Returns: { payment_count: number; collected_revenue: number; fines_issued: number; outstanding_fines: number }[];
      };
      get_incident_report_summary: {
        Args: { p_start?: string | null; p_end?: string | null; p_road_id?: string | null; p_officer_id?: string | null; p_type?: TrafficIncidentType | null; p_status?: TrafficIncidentStatus | null };
        Returns: { total_incidents: number; active_incidents: number; resolved_incidents: number }[];
      };
      get_ticket_report_breakdown: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null };
        Returns: ReportBreakdownRow[];
      };
      get_payment_report_breakdown: {
        Args: { p_start?: string | null; p_end?: string | null; p_officer_id?: string | null; p_violation_id?: string | null; p_status?: TicketStatus | null; p_method?: PaymentMethod | null };
        Returns: ReportBreakdownRow[];
      };
      get_congested_road_report: {
        Args: { p_start?: string | null; p_end?: string | null; p_road_id?: string | null; p_officer_id?: string | null; p_condition?: TrafficCondition | null };
        Returns: CongestedRoadReportRow[];
      };
      search_activity_logs: {
        Args: { p_start?: string | null; p_end?: string | null; p_actor_id?: string | null; p_action?: string | null; p_entity_type?: string | null; p_entity_id?: string | null; p_search?: string | null; p_page?: number; p_page_size?: number };
        Returns: ActivityLogReportRow[];
      };
      get_report_filter_options: {
        Args: { p_kind: string };
        Returns: ReportFilterOption[];
      };
      configure_invited_profile: {
        Args: { p_user_id: string; p_full_name: string; p_email: string; p_phone: string | null; p_role: AppRole; p_is_active: boolean };
        Returns: string;
      };
      update_managed_profile: {
        Args: { p_user_id: string; p_role: AppRole; p_is_active: boolean };
        Returns: string;
      };
    };
    Enums: {
      app_role: AppRole;
      traffic_condition: TrafficCondition;
      traffic_incident_type: TrafficIncidentType;
      traffic_incident_status: TrafficIncidentStatus;
      ticket_status: TicketStatus;
      payment_method: PaymentMethod;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
