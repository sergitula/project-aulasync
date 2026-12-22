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
      app_settings: {
        Row: {
          confirmation_lead_minutes: number
          currency: string
          default_capacity_mode: Database["public"]["Enums"]["capacity_mode"]
          default_mixed_capacity: number
          earnings_reset_at: string | null
          id: number
          last_cron_run_at: string | null
          maintenance_enabled: boolean
          maintenance_message: string | null
          notify_student_on_admin_add: boolean
          notify_student_on_admin_remove: boolean
          recess_enabled: boolean
          recess_message: string | null
          recess_return_date: string | null
          reminder_dispatch_mode: string
          student_booking_enabled: boolean
          teacher_display_name: string
          teacher_notification_email: string | null
          teacher_notify_on_booking_changes: boolean
          teacher_reminder_enabled: boolean
          teacher_reminder_lead_minutes: number
          teacher_whatsapp: string | null
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confirmation_lead_minutes?: number
          currency?: string
          default_capacity_mode?: Database["public"]["Enums"]["capacity_mode"]
          default_mixed_capacity?: number
          earnings_reset_at?: string | null
          id?: number
          last_cron_run_at?: string | null
          maintenance_enabled?: boolean
          maintenance_message?: string | null
          notify_student_on_admin_add?: boolean
          notify_student_on_admin_remove?: boolean
          recess_enabled?: boolean
          recess_message?: string | null
          recess_return_date?: string | null
          reminder_dispatch_mode?: string
          student_booking_enabled?: boolean
          teacher_display_name?: string
          teacher_notification_email?: string | null
          teacher_notify_on_booking_changes?: boolean
          teacher_reminder_enabled?: boolean
          teacher_reminder_lead_minutes?: number
          teacher_whatsapp?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          confirmation_lead_minutes?: number
          currency?: string
          default_capacity_mode?: Database["public"]["Enums"]["capacity_mode"]
          default_mixed_capacity?: number
          earnings_reset_at?: string | null
          id?: number
          last_cron_run_at?: string | null
          maintenance_enabled?: boolean
          maintenance_message?: string | null
          notify_student_on_admin_add?: boolean
          notify_student_on_admin_remove?: boolean
          recess_enabled?: boolean
          recess_message?: string | null
          recess_return_date?: string | null
          reminder_dispatch_mode?: string
          student_booking_enabled?: boolean
          teacher_display_name?: string
          teacher_notification_email?: string | null
          teacher_notify_on_booking_changes?: boolean
          teacher_reminder_enabled?: boolean
          teacher_reminder_lead_minutes?: number
          teacher_whatsapp?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          cancelled_at: string | null
          confirmation_sent_at: string | null
          confirmation_token: string
          confirmed_at: string | null
          created_at: string
          group_code: string | null
          id: string
          is_admin_exception: boolean
          modality: string
          session_group_id: string
          slot_id: string
          status: Database["public"]["Enums"]["booking_status"]
          student_id: string
          subject_id: string
          teacher_reminder_sent_at: string | null
          topic: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          confirmation_sent_at?: string | null
          confirmation_token?: string
          confirmed_at?: string | null
          created_at?: string
          group_code?: string | null
          id?: string
          is_admin_exception?: boolean
          modality?: string
          session_group_id?: string
          slot_id: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id: string
          subject_id: string
          teacher_reminder_sent_at?: string | null
          topic?: string | null
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          confirmation_sent_at?: string | null
          confirmation_token?: string
          confirmed_at?: string | null
          created_at?: string
          group_code?: string | null
          id?: string
          is_admin_exception?: boolean
          modality?: string
          session_group_id?: string
          slot_id?: string
          status?: Database["public"]["Enums"]["booking_status"]
          student_id?: string
          subject_id?: string
          teacher_reminder_sent_at?: string | null
          topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_slot_id_fkey"
            columns: ["slot_id"]
            isOneToOne: false
            referencedRelation: "schedule_slots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      ledger_entries: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          created_by: string | null
          entry_type: Database["public"]["Enums"]["ledger_entry_type"]
          id: string
          note: string | null
          occurred_at: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type: Database["public"]["Enums"]["ledger_entry_type"]
          id?: string
          note?: string | null
          occurred_at?: string
          student_id: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_type?: Database["public"]["Enums"]["ledger_entry_type"]
          id?: string
          note?: string | null
          occurred_at?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ledger_entries_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ledger_entries_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          notification_type: string
          provider: string | null
          recipient_email: string
          session_group_id: string | null
          status: string
          student_id: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          notification_type: string
          provider?: string | null
          recipient_email: string
          session_group_id?: string | null
          status: string
          student_id?: string | null
          subject: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          notification_type?: string
          provider?: string | null
          recipient_email?: string
          session_group_id?: string | null
          status?: string
          student_id?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      parent_student_links: {
        Row: {
          created_at: string
          id: string
          parent_id: string
          relationship_label: string
          student_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          parent_id: string
          relationship_label?: string
          student_id: string
        }
        Update: {
          created_at?: string
          id?: string
          parent_id?: string
          relationship_label?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "parent_student_links_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parent_student_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pricing_items: {
        Row: {
          conditions: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_default_base_rate: boolean
          item_type: Database["public"]["Enums"]["pricing_type"]
          price_amount: number
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conditions?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_default_base_rate?: boolean
          item_type: Database["public"]["Enums"]["pricing_type"]
          price_amount: number
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          conditions?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_default_base_rate?: boolean
          item_type?: Database["public"]["Enums"]["pricing_type"]
          price_amount?: number
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          archived_at: string | null
          auth_user_id: string | null
          can_book: boolean
          created_at: string
          email: string | null
          first_name: string | null
          id: string
          is_active: boolean
          last_name: string | null
          profile_completed: boolean
          role: Database["public"]["Enums"]["user_role"]
          teacher_notes: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          auth_user_id?: string | null
          can_book?: boolean
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          is_active?: boolean
          last_name?: string | null
          profile_completed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          teacher_notes?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          archived_at?: string | null
          auth_user_id?: string | null
          can_book?: boolean
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          is_active?: boolean
          last_name?: string | null
          profile_completed?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          teacher_notes?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      schedule_slots: {
        Row: {
          blocked_reason: string | null
          capacity_mode: Database["public"]["Enums"]["capacity_mode"] | null
          created_at: string
          end_time: string
          id: string
          is_blocked: boolean
          max_mixed_capacity: number | null
          shift: Database["public"]["Enums"]["shift_period"]
          slot_date: string
          start_time: string
          template_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_reason?: string | null
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"] | null
          created_at?: string
          end_time: string
          id?: string
          is_blocked?: boolean
          max_mixed_capacity?: number | null
          shift: Database["public"]["Enums"]["shift_period"]
          slot_date: string
          start_time: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          blocked_reason?: string | null
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"] | null
          created_at?: string
          end_time?: string
          id?: string
          is_blocked?: boolean
          max_mixed_capacity?: number | null
          shift?: Database["public"]["Enums"]["shift_period"]
          slot_date?: string
          start_time?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_slots_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "schedule_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_templates: {
        Row: {
          capacity_mode: Database["public"]["Enums"]["capacity_mode"] | null
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean
          max_mixed_capacity: number | null
          shift: Database["public"]["Enums"]["shift_period"]
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"] | null
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean
          max_mixed_capacity?: number | null
          shift: Database["public"]["Enums"]["shift_period"]
          start_time: string
          updated_at?: string
        }
        Update: {
          capacity_mode?: Database["public"]["Enums"]["capacity_mode"] | null
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean
          max_mixed_capacity?: number | null
          shift?: Database["public"]["Enums"]["shift_period"]
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_maintenance_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_add_booking: {
        Args: {
          p_group_code?: string
          p_is_exception?: boolean
          p_slot_id: string
          p_student_id: string
          p_subject_id: string
          p_topic?: string
        }
        Returns: string
      }
      admin_add_consecutive_bookings: {
        Args: {
          p_group_code?: string
          p_is_exception?: boolean
          p_modality?: string
          p_slot_ids: string[]
          p_student_id: string
          p_subject_id: string
          p_topic?: string
        }
        Returns: string
      }
      admin_block_slot: {
        Args: { p_blocked_reason?: string; p_slot_id: string }
        Returns: number
      }
      admin_block_slots_range: {
        Args: {
          p_blocked_reason?: string
          p_end_time: string
          p_slot_date: string
          p_start_time: string
        }
        Returns: {
          blocked_slots: number
          cancelled_bookings: number
        }[]
      }
      admin_delete_empty_slots_range: {
        Args: {
          p_end_time?: string
          p_slot_date: string
          p_start_time?: string
        }
        Returns: {
          deleted_slots: number
          skipped_with_bookings: number
        }[]
      }
      admin_delete_slots_by_date_range: {
        Args: {
          p_end_time?: string
          p_from_date: string
          p_start_time?: string
          p_to_date: string
        }
        Returns: {
          deleted_slots: number
          skipped_with_bookings: number
        }[]
      }
      admin_delete_student: { Args: { p_student_id: string }; Returns: boolean }
      admin_force_delete_slot: { Args: { p_slot_id: string }; Returns: number }
      admin_mark_session_not_taught: {
        Args: { p_session_group_id: string }
        Returns: number
      }
      admin_mark_session_taught: {
        Args: {
          p_amount: number
          p_note?: string
          p_session_group_id: string
          p_taught_booking_ids?: string[]
        }
        Returns: string
      }
      admin_revert_session_status: {
        Args: { p_session_group_id: string }
        Returns: number
      }
      admin_set_default_base_rate: {
        Args: { p_pricing_item_id: string }
        Returns: boolean
      }
      book_consecutive_slots: {
        Args: {
          p_group_code?: string
          p_slot_ids: string[]
          p_subject_id: string
          p_topic?: string
        }
        Returns: string
      }
      book_consecutive_slots_multi: {
        Args: {
          p_group_code?: string
          p_modality?: string
          p_slot_ids: string[]
          p_subject_ids: string[]
          p_target_student_id?: string
          p_topic?: string
        }
        Returns: string
      }
      book_slot: {
        Args: {
          p_group_code?: string
          p_slot_id: string
          p_subject_id: string
          p_topic?: string
        }
        Returns: string
      }
      can_access_during_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      cancel_own_booking: { Args: { p_booking_id: string }; Returns: boolean }
      cancel_own_booking_session: {
        Args: { p_session_group_id: string }
        Returns: number
      }
      get_public_schedule_availability: {
        Args: { p_from: string; p_to: string }
        Returns: {
          active_bookings_count: number
          blocked_reason: string
          effective_capacity_mode: Database["public"]["Enums"]["capacity_mode"]
          effective_max_capacity: number
          end_time: string
          is_blocked: boolean
          shift: Database["public"]["Enums"]["shift_period"]
          slot_date: string
          slot_id: string
          start_time: string
          strict_group_code: string
          strict_subject_id: string
          strict_subject_name: string
          strict_topic: string
        }[]
      }
      respond_booking_confirmation: {
        Args: { p_action: string; p_token: string }
        Returns: {
          end_time: string
          outcome: string
          slot_date: string
          start_time: string
          subjects_summary: string
        }[]
      }
    }
    Enums: {
      booking_status:
        | "booked"
        | "confirmed"
        | "cancelled_by_student"
        | "cancelled_by_admin"
        | "taught"
        | "not_taught"
      capacity_mode: "strict" | "mixed"
      ledger_entry_type: "charge" | "payment"
      pricing_type: "single_class" | "pack" | "promotion"
      shift_period: "morning" | "afternoon"
      user_role: "student" | "admin"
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
    Enums: {
      booking_status: [
        "booked",
        "confirmed",
        "cancelled_by_student",
        "cancelled_by_admin",
        "taught",
        "not_taught",
      ],
      capacity_mode: ["strict", "mixed"],
      ledger_entry_type: ["charge", "payment"],
      pricing_type: ["single_class", "pack", "promotion"],
      shift_period: ["morning", "afternoon"],
      user_role: ["student", "admin"],
    },
  },
} as const
