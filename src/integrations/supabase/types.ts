export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          user_id: string
          display_name: string | null
          email: string | null
          plan: string
          business_name: string | null
          business_type: string | null
          clients_range: string | null
          client_count: string | null
          phone: string | null
          pix_key_type: string | null
          pix_key_value: string | null
          whatsapp_connected: boolean | null
          onboarded: boolean | null
          onboarded_at: string | null
          created_at: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          stripe_price_id: string | null
          stripe_current_period_end: string | null
          subscription_status: string | null
          current_plan: string | null
          stripe_test_customer_id: string | null
          stripe_test_subscription_id: string | null
          cancel_at_period_end: boolean | null
          company_name: string | null
          pix_key: string | null
          whatsapp_instance_name: string | null
          default_message_template: string | null
          trial_expiration_date: string | null
        }
        Insert: {
          user_id: string
          display_name?: string | null
          email?: string | null
          plan?: string | null
          business_name?: string | null
          business_type?: string | null
          clients_range?: string | null
          client_count?: string | null
          phone?: string | null
          pix_key_type?: string | null
          pix_key_value?: string | null
          whatsapp_connected?: boolean | null
          onboarded?: boolean | null
          onboarded_at?: string | null
          created_at?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          subscription_status?: string | null
          current_plan?: string | null
          stripe_test_customer_id?: string | null
          stripe_test_subscription_id?: string | null
          cancel_at_period_end?: boolean | null
          company_name?: string | null
          pix_key?: string | null
          whatsapp_instance_name?: string | null
          default_message_template?: string | null
          trial_expiration_date?: string | null
        }
        Update: {
          user_id?: string
          display_name?: string | null
          email?: string | null
          plan?: string
          business_name?: string | null
          business_type?: string | null
          clients_range?: string | null
          client_count?: string | null
          phone?: string | null
          pix_key_type?: string | null
          pix_key_value?: string | null
          whatsapp_connected?: boolean | null
          onboarded?: boolean | null
          onboarded_at?: string | null
          created_at?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          stripe_price_id?: string | null
          stripe_current_period_end?: string | null
          subscription_status?: string | null
          current_plan?: string | null
          stripe_test_customer_id?: string | null
          stripe_test_subscription_id?: string | null
          cancel_at_period_end?: boolean | null
          company_name?: string | null
          pix_key?: string | null
          whatsapp_instance_name?: string | null
          default_message_template?: string | null
          trial_expiration_date?: string | null
        }
        Relationships: []
      }
      clients: {
        Row: {
          id: string
          user_id: string
          name: string
          email: string | null
          phone: string | null
          plan_name: string | null
          status: string
          due_day: number | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          email?: string | null
          phone?: string | null
          plan_name?: string | null
          status?: string
          due_day?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          email?: string | null
          phone?: string | null
          plan_name?: string | null
          status?: string
          due_day?: number | null
          created_at?: string
        }
        Relationships: []
      }
      mercadopago_accounts: {
        Row: { user_id: string; access_token: string; webhook_key: string; created_at: string }
        Insert: { user_id: string; access_token: string; webhook_key?: string; created_at?: string }
        Update: { user_id?: string; access_token?: string; webhook_key?: string; created_at?: string }
        Relationships: []
      }
      charges: {
        Row: {
          id: string
          user_id: string
          client_id: string | null
          amount: number
          due_date: string | null
          status: string
          paid_at: string | null
          mercadopago_payment_id: string | null
          pix_copy_paste: string | null
          pix_qr_code: string | null
          whatsapp_instance_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          client_id?: string | null
          amount: number
          due_date?: string | null
          status?: string
          paid_at?: string | null
          mercadopago_payment_id?: string | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          whatsapp_instance_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          client_id?: string | null
          amount?: number
          due_date?: string | null
          status?: string
          paid_at?: string | null
          mercadopago_payment_id?: string | null
          pix_copy_paste?: string | null
          pix_qr_code?: string | null
          whatsapp_instance_id?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "charges_client_id_fkey"
            columns: ["client_id"]
            referencedRelation: "users_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "charges_whatsapp_instance_id_fkey"
            columns: ["whatsapp_instance_id"]
            referencedRelation: "whatsapp_instances"
            referencedColumns: ["id"]
          }
        ]
      }
      whatsapp_instances: {
        Row: {
          id: string
          user_id: string
          instance_name: string
          name: string
          phone_number: string | null
          status: string
          is_default: boolean
          token: string | null
          connected_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          instance_name: string
          name?: string
          phone_number?: string | null
          status?: string
          is_default?: boolean
          token?: string | null
          connected_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          instance_name?: string
          name?: string
          phone_number?: string | null
          status?: string
          is_default?: boolean
          token?: string | null
          connected_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      receipts: {
        Row: {
          id: string
          user_id: string
          payment_id: string
          client_id: string | null
          amount: number
          description: string | null
          receipt_number: string
          issued_at: string
          sent_at: string | null
          status: string
          pdf_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          payment_id: string
          client_id?: string | null
          amount: number
          description?: string | null
          receipt_number?: string
          issued_at?: string
          sent_at?: string | null
          status?: string
          pdf_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          payment_id?: string
          client_id?: string | null
          amount?: number
          description?: string | null
          receipt_number?: string
          issued_at?: string
          sent_at?: string | null
          status?: string
          pdf_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receipts_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "charges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "receipts_client_id_fkey"
            columns: ["client_id"]
            referencedRelation: "users_clients"
            referencedColumns: ["id"]
          }
        ]
      }
      receipt_settings: {
        Row: {
          id: string
          user_id: string
          company_name: string | null
          trade_name: string | null
          logo_url: string | null
          primary_color: string
          title_color: string
          accent_color: string
          footer_message: string | null
          custom_message: string | null
          cnpj: string | null
          phone: string | null
          email: string | null
          website: string | null
          address: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          company_name?: string | null
          trade_name?: string | null
          logo_url?: string | null
          primary_color?: string
          title_color?: string
          accent_color?: string
          footer_message?: string | null
          custom_message?: string | null
          cnpj?: string | null
          phone?: string | null
          email?: string | null
          website?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          company_name?: string | null
          trade_name?: string | null
          logo_url?: string | null
          primary_color?: string
          title_color?: string
          accent_color?: string
          footer_message?: string | null
          custom_message?: string | null
          cnpj?: string | null
          phone?: string | null
          email?: string | null
          website?: string | null
          address?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "receipt_settings_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      company_settings: {
        Row: {
          id: string
          user_id: string
          company_name: string
          pix_key_type: string
          pix_key: string
          pix_receiver_name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          company_name: string
          pix_key_type: string
          pix_key: string
          pix_receiver_name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          company_name?: string
          pix_key_type?: string
          pix_key?: string
          pix_receiver_name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      cron_locks: {
        Row: {
          id: string
          created_at: string
        }
        Insert: {
          id: string
          created_at?: string
        }
        Update: {
          id?: string
          created_at?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          id: string
          owner_id: string
          member_id: string
          role: string
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          member_id: string
          role: string
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          member_id?: string
          role?: string
          created_at?: string
        }
        Relationships: []
      }
      recurring_templates: {
        Row: {
          id: string
          user_id: string
          client_id: string
          amount: number
          due_day: number
          last_generated_month: string | null
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          client_id: string
          amount: number
          due_day: number
          last_generated_month?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          client_id?: string
          amount?: number
          due_day?: number
          last_generated_month?: string | null
          status?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_templates_client_id_fkey"
            columns: ["client_id"]
            referencedRelation: "users_clients"
            referencedColumns: ["id"]
          }
        ]
      }
      charge_reminder_logs: {
        Row: {
          id: string
          charge_id: string
          reminder_type: string
          sent_at: string
        }
        Insert: {
          id?: string
          charge_id: string
          reminder_type: string
          sent_at?: string
        }
        Update: {
          id?: string
          charge_id?: string
          reminder_type?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "charge_reminder_logs_charge_id_fkey"
            columns: ["charge_id"]
            referencedRelation: "charges"
            referencedColumns: ["id"]
          }
        ]
      }
      tags: {
        Row: {
          id: string
          user_id: string
          name: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          created_at?: string
        }
        Relationships: []
      }
      client_tags: {
        Row: {
          client_id: string
          tag_id: string
        }
        Insert: {
          client_id: string
          tag_id: string
        }
        Update: {
          client_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_tags_client_id_fkey"
            columns: ["client_id"]
            referencedRelation: "users_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tags_tag_id_fkey"
            columns: ["tag_id"]
            referencedRelation: "tags"
            referencedColumns: ["id"]
          }
        ]
      }
      custom_payment_pages: {
        Row: {
          id: string
          user_id: string
          company_name: string
          logo_url: string | null
          theme_color: string
          layout: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          company_name: string
          logo_url?: string | null
          theme_color?: string
          layout?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          company_name?: string
          logo_url?: string | null
          theme_color?: string
          layout?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          role: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          role?: string
          created_at?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          id: string
          admin_id: string
          admin_email: string | null
          action: string
          target_user_id: string | null
          target_email: string | null
          details: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          admin_id: string
          admin_email?: string | null
          action: string
          target_user_id?: string | null
          target_email?: string | null
          details?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          admin_id?: string
          admin_email?: string | null
          action?: string
          target_user_id?: string | null
          target_email?: string | null
          details?: Json | null
          created_at?: string
        }
        Relationships: []
      }
      security_events: {
        Row: {
          id: string
          ip: string | null
          user_id: string | null
          action: string
          details: string | null
          created_at: string
        }
        Insert: {
          id?: string
          ip?: string | null
          user_id?: string | null
          action: string
          details?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          ip?: string | null
          user_id?: string | null
          action?: string
          details?: string | null
          created_at?: string
        }
        Relationships: []
      }
      whatsapp_connections: {
        Row: {
          id: string
          user_id: string
          instance_id: string | null
          token: string | null
          phone_number: string | null
          phone: string | null
          status: string
          connected_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          instance_id?: string | null
          token?: string | null
          phone_number?: string | null
          phone?: string | null
          status?: string
          connected_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          instance_id?: string | null
          token?: string | null
          phone_number?: string | null
          phone?: string | null
          status?: string
          connected_at?: string | null
          created_at?: string
        }
        Relationships: []
      }
      users_clients: {
        Row: {
          id: string
          user_id: string
          name: string
          email: string | null
          phone: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          email?: string | null
          phone: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          email?: string | null
          phone?: string
          created_at?: string
        }
        Relationships: []
      }
      whatsapp_message_logs: {
        Row: {
          id: string
          user_id: string
          client_id: string | null
          phone: string
          message: string
          status: string
          error_message: string | null
          message_id: string | null
          created_at: string
          sent_at: string | null
        }
        Insert: {
          id?: string
          user_id: string
          client_id?: string | null
          phone: string
          message: string
          status?: string
          error_message?: string | null
          message_id?: string | null
          created_at?: string
          sent_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          client_id?: string | null
          phone?: string
          message?: string
          status?: string
          error_message?: string | null
          message_id?: string | null
          created_at?: string
          sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_message_logs_client_id_fkey"
            columns: ["client_id"]
            referencedRelation: "users_clients"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
