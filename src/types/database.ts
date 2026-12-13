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
};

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

export type TrafficReportRow = {
  id: string;
  road_id: string;
  condition: TrafficCondition;
  submitted_at: string;
  reporting_officer_id: string;
  description: string | null;
  is_demo: boolean;
};

export type RoadConditionStatusRow = Omit<
  RoadRow,
  "created_by" | "updated_by" | "created_at" | "updated_at"
> & {
  current_condition: TrafficCondition | "unknown";
  latest_report_at: string | null;
  latest_reporter_id: string | null;
  is_demo: boolean;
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
        };
        Update: Partial<ProfileRow>;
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
          reporting_officer_id: string;
          description?: string | null;
          is_demo?: boolean;
        };
        Update: Partial<TrafficReportRow>;
        Relationships: [];
      };
    };
    Views: {
      road_condition_status: {
        Row: RoadConditionStatusRow;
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
    };
    Enums: {
      app_role: AppRole;
      traffic_condition: TrafficCondition;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
