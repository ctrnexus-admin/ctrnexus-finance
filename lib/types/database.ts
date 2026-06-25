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
      participants: {
        Row: {
          id: string
          user_id: string
          name: string
          relationship_type: 'socio' | 'prestador' | 'prestador_externo'
          participation_percentage: number
          fixed_monthly_amount: number
          receives_pro_labore: boolean
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          name: string
          relationship_type?: 'socio' | 'prestador' | 'prestador_externo'
          participation_percentage?: number
          fixed_monthly_amount?: number
          receives_pro_labore?: boolean
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          relationship_type?: 'socio' | 'prestador' | 'prestador_externo'
          participation_percentage?: number
          fixed_monthly_amount?: number
          receives_pro_labore?: boolean
          active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      transactions: {
        Row: {
          id: string
          user_id: string
          date: string
          type: 'receita' | 'despesa' | 'aporte' | 'imposto_nf' | 'pro_labore' | 'inss' | 'devolucao_aporte'
          amount: number
          description: string
          participant_id: string | null
          closing_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          date?: string
          type: 'receita' | 'despesa' | 'aporte' | 'imposto_nf' | 'pro_labore' | 'inss' | 'devolucao_aporte'
          amount: number
          description?: string
          participant_id?: string | null
          closing_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          date?: string
          type?: 'receita' | 'despesa' | 'aporte' | 'imposto_nf' | 'pro_labore' | 'inss' | 'devolucao_aporte'
          amount?: number
          description?: string
          participant_id?: string | null
          closing_id?: string | null
          created_at?: string
        }
      }
      monthly_closings: {
        Row: {
          id: string
          user_id: string
          month: number
          year: number
          company_retained_amount: number
          snapshot_data: Json
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          month: number
          year: number
          company_retained_amount?: number
          snapshot_data: Json
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          month?: number
          year?: number
          company_retained_amount?: number
          snapshot_data?: Json
          created_at?: string
        }
      }
      distributions: {
        Row: {
          id: string
          user_id: string
          closing_id: string
          participant_id: string
          pro_labore_amount: number
          distribution_amount: number
          return_amount: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          closing_id: string
          participant_id: string
          pro_labore_amount?: number
          distribution_amount?: number
          return_amount?: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          closing_id?: string
          participant_id?: string
          pro_labore_amount?: number
          distribution_amount?: number
          return_amount?: number
          created_at?: string
        }
      }
      settings: {
        Row: {
          id: string
          user_id: string
          plr_enabled: boolean
          nf_enabled: boolean
          pro_labore_amount: number
          nf_tax_rate: number
          inss_rate: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          plr_enabled?: boolean
          nf_enabled?: boolean
          pro_labore_amount?: number
          nf_tax_rate?: number
          inss_rate?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          plr_enabled?: boolean
          nf_enabled?: boolean
          pro_labore_amount?: number
          nf_tax_rate?: number
          inss_rate?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      transaction_type: 'receita' | 'despesa' | 'aporte' | 'imposto_nf' | 'pro_labore' | 'inss' | 'devolucao_aporte'
      relationship_type: 'socio' | 'prestador'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Participant = Database['public']['Tables']['participants']['Row']
