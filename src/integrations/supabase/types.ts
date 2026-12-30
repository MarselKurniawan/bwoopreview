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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          id: string
          image_url: string
          is_active: boolean
          link_label: string
          link_url: string
          poster_text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url?: string
          is_active?: boolean
          link_label?: string
          link_url?: string
          poster_text?: string
          updated_at?: string
        }
        Update: {
          id?: string
          image_url?: string
          is_active?: boolean
          link_label?: string
          link_url?: string
          poster_text?: string
          updated_at?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number: string
          account_type: string
          created_at: string | null
          id: string
          provider: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          account_type: string
          created_at?: string | null
          id?: string
          provider: string
          user_id: string
        }
        Update: {
          account_name?: string
          account_number?: string
          account_type?: string
          created_at?: string | null
          id?: string
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      company_legality: {
        Row: {
          created_at: string
          description: string
          document_number: string
          id: string
          image_url: string
          sort_order: number
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          document_number?: string
          id?: string
          image_url?: string
          sort_order?: number
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          document_number?: string
          id?: string
          image_url?: string
          sort_order?: number
          status?: string
          title?: string
        }
        Relationships: []
      }
      coupon_redemptions: {
        Row: {
          coupon_id: string
          id: string
          redeemed_at: string
          reward_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          coupon_id: string
          id?: string
          redeemed_at?: string
          reward_amount?: number
          user_id: string
        }
        Update: {
          coupon_id?: string
          id?: string
          redeemed_at?: string
          reward_amount?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          code: string
          created_at: string | null
          current_uses: number
          id: string
          is_used: boolean | null
          max_uses: number
          reward_amount: number | null
          reward_max: number
          reward_min: number
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          current_uses?: number
          id?: string
          is_used?: boolean | null
          max_uses?: number
          reward_amount?: number | null
          reward_max?: number
          reward_min?: number
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          current_uses?: number
          id?: string
          is_used?: boolean | null
          max_uses?: number
          reward_amount?: number | null
          reward_max?: number
          reward_min?: number
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      daily_checkins: {
        Row: {
          checked_in_at: string
          created_at: string
          day_number: number
          id: string
          reward_amount: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_in_at?: string
          created_at?: string
          day_number?: number
          id?: string
          reward_amount?: number
          user_id: string
        }
        Update: {
          checked_in_at?: string
          created_at?: string
          day_number?: number
          id?: string
          reward_amount?: number
          user_id?: string
        }
        Relationships: []
      }
      investments: {
        Row: {
          amount: number
          created_at: string | null
          daily_income: number
          days_remaining: number
          id: string
          last_claimed_at: string | null
          product_id: string | null
          product_name: string
          profit_mode: string
          status: string | null
          term_type: string
          total_earned: number | null
          total_income: number
          user_id: string
          validity: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          daily_income: number
          days_remaining: number
          id?: string
          last_claimed_at?: string | null
          product_id?: string | null
          product_name: string
          profit_mode?: string
          status?: string | null
          term_type?: string
          total_earned?: number | null
          total_income: number
          user_id: string
          validity: number
        }
        Update: {
          amount?: number
          created_at?: string | null
          daily_income?: number
          days_remaining?: number
          id?: string
          last_claimed_at?: string | null
          product_id?: string | null
          product_name?: string
          profit_mode?: string
          status?: string | null
          term_type?: string
          total_earned?: number | null
          total_income?: number
          user_id?: string
          validity?: number
        }
        Relationships: [
          {
            foreignKeyName: "investments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          body: string
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          published_at: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          published_at?: string
          summary?: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          published_at?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          metadata: Json | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          metadata?: Json | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          attempts: number
          code: string
          created_at: string
          expires_at: string
          id: string
          is_verified: boolean | null
          phone: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          created_at?: string
          expires_at: string
          id?: string
          is_verified?: boolean | null
          phone: string
        }
        Update: {
          attempts?: number
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_verified?: boolean | null
          phone?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string | null
          daily_income: number
          description: string | null
          id: string
          image: string | null
          is_active: boolean | null
          max_per_user: number | null
          name: string
          price: number
          profit_mode: string
          promo_daily_income: number | null
          promo_price: number | null
          promo_validity: number | null
          stock: number | null
          term_type: string
          total_income: number
          validity: number
          vip_level: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string | null
          daily_income: number
          description?: string | null
          id?: string
          image?: string | null
          is_active?: boolean | null
          max_per_user?: number | null
          name: string
          price: number
          profit_mode?: string
          promo_daily_income?: number | null
          promo_price?: number | null
          promo_validity?: number | null
          stock?: number | null
          term_type?: string
          total_income: number
          validity: number
          vip_level?: number | null
        }
        Update: {
          category?: string
          created_at?: string | null
          daily_income?: number
          description?: string | null
          id?: string
          image?: string | null
          is_active?: boolean | null
          max_per_user?: number | null
          name?: string
          price?: number
          profit_mode?: string
          promo_daily_income?: number | null
          promo_price?: number | null
          promo_validity?: number | null
          stock?: number | null
          term_type?: string
          total_income?: number
          validity?: number
          vip_level?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          balance: number | null
          created_at: string | null
          email: string
          id: string
          name: string
          phone: string | null
          rabat_income: number | null
          referral_code: string | null
          referred_by: string | null
          team_income: number | null
          total_income: number | null
          total_recharge: number | null
          total_withdraw: number | null
          updated_at: string | null
          user_id: string
          vip_level: number | null
        }
        ComputedFields: never
        Insert: {
          balance?: number | null
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string | null
          rabat_income?: number | null
          referral_code?: string | null
          referred_by?: string | null
          team_income?: number | null
          total_income?: number | null
          total_recharge?: number | null
          total_withdraw?: number | null
          updated_at?: string | null
          user_id: string
          vip_level?: number | null
        }
        Update: {
          balance?: number | null
          created_at?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string | null
          rabat_income?: number | null
          referral_code?: string | null
          referred_by?: string | null
          team_income?: number | null
          total_income?: number | null
          total_recharge?: number | null
          total_withdraw?: number | null
          updated_at?: string | null
          user_id?: string
          vip_level?: number | null
        }
        Relationships: []
      }
      qris_settings: {
        Row: {
          active: boolean
          id: boolean
          image_url: string | null
          merchant_name: string | null
          note: string | null
          unique_code: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: boolean
          image_url?: string | null
          merchant_name?: string | null
          note?: string | null
          unique_code?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          id?: boolean
          image_url?: string | null
          merchant_name?: string | null
          note?: string | null
          unique_code?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      qris_webhook: {
        Row: {
          id: boolean
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          token?: string
          updated_at?: string
        }
        Update: {
          id?: boolean
          token?: string
          updated_at?: string
        }
        Relationships: []
      }
      rentals: {
        Row: {
          amount: number
          created_at: string | null
          daily_income: number
          days_remaining: number
          id: string
          last_claimed_at: string | null
          product_id: string | null
          product_name: string
          profit_mode: string
          status: string | null
          term_type: string
          total_earned: number | null
          total_income: number
          user_id: string
          validity: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          daily_income: number
          days_remaining: number
          id?: string
          last_claimed_at?: string | null
          product_id?: string | null
          product_name: string
          profit_mode?: string
          status?: string | null
          term_type?: string
          total_earned?: number | null
          total_income: number
          user_id: string
          validity: number
        }
        Update: {
          amount?: number
          created_at?: string | null
          daily_income?: number
          days_remaining?: number
          id?: string
          last_claimed_at?: string | null
          product_id?: string | null
          product_name?: string
          profit_mode?: string
          status?: string | null
          term_type?: string
          total_earned?: number | null
          total_income?: number
          user_id?: string
          validity?: number
        }
        Relationships: [
          {
            foreignKeyName: "rentals_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      service_contacts: {
        Row: {
          created_at: string
          id: string
          label: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          phone: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          phone?: string
        }
        Relationships: []
      }
      spin_rewards: {
        Row: {
          amount: number
          created_at: string
          fill: string
          id: string
          image_url: string | null
          is_active: boolean
          is_physical: boolean
          label: string
          sort_order: number
          weight: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          fill?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_physical?: boolean
          label: string
          sort_order?: number
          weight?: number
        }
        Update: {
          amount?: number
          created_at?: string
          fill?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_physical?: boolean
          label?: string
          sort_order?: number
          weight?: number
        }
        Relationships: []
      }
      spin_tickets: {
        Row: {
          created_at: string
          id: string
          is_used: boolean
          reward_amount: number | null
          source: string
          source_user_id: string | null
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_used?: boolean
          reward_amount?: number | null
          source?: string
          source_user_id?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_used?: boolean
          reward_amount?: number | null
          source?: string
          source_user_id?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          created_at: string | null
          description: string | null
          id: string
          payment_metadata: Json | null
          payment_method: string | null
          payment_reference: string | null
          payment_url: string | null
          status: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          description?: string | null
          id?: string
          payment_metadata?: Json | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_url?: string | null
          status?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string | null
          id?: string
          payment_metadata?: Json | null
          payment_method?: string | null
          payment_reference?: string | null
          payment_url?: string | null
          status?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vip_settings: {
        Row: {
          id: string
          required_deposit: number
          required_members: number
          title: string | null
          updated_at: string | null
          vip_level: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          required_deposit?: number
          required_members?: number
          title?: string | null
          updated_at?: string | null
          vip_level: number
        }
        Update: {
          id?: string
          required_deposit?: number
          required_members?: number
          title?: string | null
          updated_at?: string | null
          vip_level?: number
        }
        Relationships: []
      }
      withdrawal_reservations: {
        Row: {
          account_snapshot: NonNullable<Json>
          bank_account_id: string
          created_at: string
          decided_by: string | null
          gross_amount: number
          net_amount: number
          refunded_at: string | null
          request_id: string
          status: string
          tax_fee: number
          transaction_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_snapshot: NonNullable<Json>
          bank_account_id: string
          created_at?: string
          decided_by?: string | null
          gross_amount: number
          net_amount: number
          refunded_at?: string | null
          request_id: string
          status?: string
          tax_fee: number
          transaction_id: string
          user_id: string
        }
        Update: {
          account_snapshot?: NonNullable<Json>
          bank_account_id?: string
          created_at?: string
          decided_by?: string | null
          gross_amount?: number
          net_amount?: number
          refunded_at?: string | null
          request_id?: string
          status?: string
          tax_fee?: number
          transaction_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawal_reservations_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_security_holds: {
        Row: {
          created_at: string
          evidence: NonNullable<Json>
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evidence: NonNullable<Json>
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          evidence?: NonNullable<Json>
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_balance: {
        Args: {
          _action: string
          _amount: number
          _request_id: string
          _user_id: string
        }
        Returns: Json
      }
      admin_cashflow_summary: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_claim_physical_prize: {
        Args: { _transaction_id: string }
        Returns: Json
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_decide_withdrawal: {
        Args: { _decision: string; _transaction_id: string }
        Returns: Json
      }
      admin_delete_investment: {
        Args: { _investment_id: string }
        Returns: Json
      }
      admin_gateway_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_grant_spin_tickets: {
        Args: { _quantity: number; _request_id: string; _user_id: string }
        Returns: Json
      }
      admin_sync_all_vip_levels: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      admin_transaction_page: {
        Args: { p_filter?: string; p_page?: number; p_page_size?: number }
        Returns: Json
      }
      claim_daily_checkin: { Args: Record<PropertyKey, never>; Returns: Json }
      claim_investment_atomic: {
        Args: { _investment_id: string }
        Returns: Json
      }
      cleanup_expired_otps: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      compute_vip_level: {
        Args: { _recharge?: number; _user_id: string }
        Returns: number
      }
      confirm_mitepay_deposit: {
        Args: { _paid_amount: number; _source: string; _transaction_id: string }
        Returns: Json
      }
      create_notification: {
        Args: {
          _message: string
          _metadata?: Json
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      decrement_product_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: boolean
      }
      ensure_my_profile: {
        Args: { _name?: string; _phone?: string; _referred_by?: string }
        Returns: undefined
      }
      generate_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_long_term_investors: {
        Args: { _user_ids: string[] }
        Returns: string[]
      }
      get_my_referral_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_team: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          created_at: string
          email: string
          id: string
          level: string
          name: string
          phone: string
          rabat_income: number
          referral_code: string
          referred_by: string
          team_income: number
          total_income: number
          total_recharge: number
          total_withdraw: number
          updated_at: string
          user_id: string
          vip_level: number
        }[]
      }
      get_my_vip_team_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_referral_team: {
        Args: { _referral_code?: string }
        Returns: {
          balance: number
          created_at: string
          email: string
          id: string
          level: string
          name: string
          phone: string
          rabat_income: number
          referral_code: string
          referred_by: string
          team_income: number
          total_income: number
          total_recharge: number
          total_withdraw: number
          updated_at: string
          user_id: string
          vip_level: number
        }[]
      }
      grant_spin_if_qualified: {
        Args: { _downline_user_id: string }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_vip_product_active: {
        Args: {
          _created_at: string
          _days_remaining: number
          _status: string
          _validity: number
        }
        Returns: boolean
      }
      random_checkin_reward: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      request_withdrawal: {
        Args: {
          _bank_account_id: string
          _gross_amount: number
          _request_id: string
        }
        Returns: Json
      }
      spin_lucky_wheel: { Args: { _ticket_id: string }; Returns: Json }
      sync_my_vip_level: { Args: Record<PropertyKey, never>; Returns: number }
      validate_referral_code: { Args: { _code: string }; Returns: boolean }
      vip_team_counts: { Args: { _user_id: string }; Returns: Json }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
