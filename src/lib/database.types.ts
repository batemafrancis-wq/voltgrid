export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          audit_id: number
          created_at: string
          entity_id: string | null
          entity_type: string
          ip_address: unknown
          new_values: Json | null
          old_values: Json | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          audit_id?: number
          created_at?: string
          entity_id?: string | null
          entity_type: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          audit_id?: number
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          ip_address?: unknown
          new_values?: Json | null
          old_values?: Json | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          amount_due: number
          bill_id: string
          billing_period: string
          created_at: string
          customer_id: string
          due_date: string
          status: string
          units_consumed: number
        }
        ComputedFields: never
        Insert: {
          amount_due: number
          bill_id: string
          billing_period: string
          created_at?: string
          customer_id: string
          due_date: string
          status?: string
          units_consumed: number
        }
        Update: {
          amount_due?: number
          bill_id?: string
          billing_period?: string
          created_at?: string
          customer_id?: string
          due_date?: string
          status?: string
          units_consumed?: number
        }
        Relationships: [
          {
            foreignKeyName: "bills_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          admin_note: string | null
          complaint_id: string
          customer_id: string
          date_reported: string
          description: string
          issue_category: string
          location: string
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          complaint_id: string
          customer_id: string
          date_reported?: string
          description: string
          issue_category: string
          location?: string
          status?: string
        }
        Update: {
          admin_note?: string | null
          complaint_id?: string
          customer_id?: string
          date_reported?: string
          description?: string
          issue_category?: string
          location?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaints_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_ratings: {
        Row: {
          comment: string
          created_at: string
          customer_id: string
          job_id: string
          rating: number
          rating_id: number
          wireman_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          customer_id: string
          job_id: string
          rating: number
          rating_id?: number
          wireman_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          customer_id?: string
          job_id?: string
          rating?: number
          rating_id?: number
          wireman_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_ratings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_ratings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["job_id"]
          },
          {
            foreignKeyName: "customer_ratings_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_reports: {
        Row: {
          admin_note: string | null
          category: string
          created_at: string
          customer_id: string
          description: string
          job_id: string | null
          report_id: number
          status: string
          updated_at: string
          wireman_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          category: string
          created_at?: string
          customer_id: string
          description: string
          job_id?: string | null
          report_id?: number
          status?: string
          updated_at?: string
          wireman_id: string
        }
        Update: {
          admin_note?: string | null
          category?: string
          created_at?: string
          customer_id?: string
          description?: string
          job_id?: string | null
          report_id?: number
          status?: string
          updated_at?: string
          wireman_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_reports_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_reports_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["job_id"]
          },
          {
            foreignKeyName: "customer_reports_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      job_ratings: {
        Row: {
          comment: string
          created_at: string
          customer_id: string
          job_id: string
          rating: number
          rating_id: number
          wireman_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          customer_id: string
          job_id: string
          rating: number
          rating_id?: number
          wireman_id: string
        }
        Update: {
          comment?: string
          created_at?: string
          customer_id?: string
          job_id?: string
          rating?: number
          rating_id?: number
          wireman_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "job_ratings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "job_ratings_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: true
            referencedRelation: "jobs"
            referencedColumns: ["job_id"]
          },
          {
            foreignKeyName: "job_ratings_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          created_at: string
          customer_id: string
          description: string
          issue: string
          job_id: string
          location: string
          priority: string
          scheduled_for: string
          status: string
          wireman_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          description?: string
          issue: string
          job_id: string
          location: string
          priority?: string
          scheduled_for: string
          status?: string
          wireman_id: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          description?: string
          issue?: string
          job_id?: string
          location?: string
          priority?: string
          scheduled_for?: string
          status?: string
          wireman_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jobs_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_paid: number
          bill_id: string
          payment_date: string
          payment_id: number
          payment_method: string
          payment_status: string
          transaction_reference: string
        }
        ComputedFields: never
        Insert: {
          amount_paid: number
          bill_id: string
          payment_date?: string
          payment_id?: number
          payment_method: string
          payment_status?: string
          transaction_reference: string
        }
        Update: {
          amount_paid?: number
          bill_id?: string
          payment_date?: string
          payment_id?: number
          payment_method?: string
          payment_status?: string
          transaction_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["bill_id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: string
          business_name: string
          business_type: string
          created_at: string
          email: string
          id: string
          legacy_user_id: number | null
          meter_number: string | null
          must_change_password: boolean
          owner_name: string
          phone: string
          role: string
        }
        ComputedFields: never
        Insert: {
          account_status?: string
          business_name: string
          business_type?: string
          created_at?: string
          email: string
          id: string
          legacy_user_id?: number | null
          meter_number?: string | null
          must_change_password?: boolean
          owner_name: string
          phone?: string
          role?: string
        }
        Update: {
          account_status?: string
          business_name?: string
          business_type?: string
          created_at?: string
          email?: string
          id?: string
          legacy_user_id?: number | null
          meter_number?: string | null
          must_change_password?: boolean
          owner_name?: string
          phone?: string
          role?: string
        }
        Relationships: []
      }
      status_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          entity_id: string
          entity_type: string
          event_id: number
          from_status: string | null
          note: string
          to_status: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          event_id?: number
          from_status?: string | null
          note?: string
          to_status?: string | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          event_id?: number
          from_status?: string | null
          note?: string
          to_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "status_events_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wireman_inquiries: {
        Row: {
          callback_phone: string
          created_at: string
          customer_id: string
          inquiry_id: number
          message: string
          status: string
          topic: string
          wireman_id: string | null
        }
        ComputedFields: never
        Insert: {
          callback_phone?: string
          created_at?: string
          customer_id: string
          inquiry_id?: number
          message: string
          status?: string
          topic: string
          wireman_id?: string | null
        }
        Update: {
          callback_phone?: string
          created_at?: string
          customer_id?: string
          inquiry_id?: number
          message?: string
          status?: string
          topic?: string
          wireman_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wireman_inquiries_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wireman_inquiries_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wireman_inquiry_messages: {
        Row: {
          created_at: string
          inquiry_id: number
          message: string
          message_id: number
          read_at: string | null
          sender_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          inquiry_id: number
          message: string
          message_id?: number
          read_at?: string | null
          sender_user_id: string
        }
        Update: {
          created_at?: string
          inquiry_id?: number
          message?: string
          message_id?: number
          read_at?: string | null
          sender_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wireman_inquiry_messages_inquiry_id_fkey"
            columns: ["inquiry_id"]
            isOneToOne: false
            referencedRelation: "wireman_inquiries"
            referencedColumns: ["inquiry_id"]
          },
          {
            foreignKeyName: "wireman_inquiry_messages_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wireman_service_rates: {
        Row: {
          rate_id: number
          rate_ugx: number
          service_type: string
          updated_at: string
          wireman_id: string
        }
        ComputedFields: never
        Insert: {
          rate_id?: number
          rate_ugx: number
          service_type: string
          updated_at?: string
          wireman_id: string
        }
        Update: {
          rate_id?: number
          rate_ugx?: number
          service_type?: string
          updated_at?: string
          wireman_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wireman_service_rates_wireman_id_fkey"
            columns: ["wireman_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_wireman_inquiry: {
        Args: { p_inquiry_id: number }
        Returns: undefined
      }
      activate_staff: { Args: Record<PropertyKey, never>; Returns: undefined }
      admin_set_account_status: {
        Args: { p_status: string; p_user_id: string }
        Returns: undefined
      }
      book_job: {
        Args: {
          p_description: string
          p_issue: string
          p_location: string
          p_priority: string
          p_scheduled_for: string
          p_wireman_id: string
        }
        Returns: string
      }
      can_view_status_event: {
        Args: { p_id: string; p_type: string }
        Returns: boolean
      }
      complete_wireman_inquiry: {
        Args: { p_inquiry_id: number }
        Returns: undefined
      }
      create_bill: {
        Args: {
          p_amount_due: number
          p_billing_period: string
          p_customer_id: string
          p_due_date: string
          p_units_consumed: number
        }
        Returns: string
      }
      create_job: {
        Args: {
          p_customer_id: string
          p_description: string
          p_issue: string
          p_location: string
          p_priority: string
          p_scheduled_for: string
          p_wireman_id: string
        }
        Returns: string
      }
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      is_active_user: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      mark_inquiry_messages_read: {
        Args: { p_inquiry_id: number }
        Returns: undefined
      }
      record_demo_payment: { Args: { p_bill_id: string }; Returns: string }
      record_login_activity: { Args: Record<PropertyKey, never>; Returns: undefined }
      send_inquiry_message: {
        Args: { p_inquiry_id: number; p_message: string }
        Returns: number
      }
      submit_job_rating: {
        Args: { p_comment?: string; p_job_id: string; p_rating: number }
        Returns: undefined
      }
      update_complaint_status: {
        Args: {
          p_admin_note?: string
          p_complaint_id: string
          p_status: string
        }
        Returns: undefined
      }
      update_job_status: {
        Args: { p_job_id: string; p_status: string }
        Returns: undefined
      }
      wireman_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          average_rating: number
          business_name: string
          completed_ratings: number
          owner_name: string
          service_rates: Json
          wireman_id: string
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
