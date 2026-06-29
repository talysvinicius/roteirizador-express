export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string
          name: string
          slug: string
          plan: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          plan?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          plan?: string
          updated_at?: string
        }
      }
      profiles: {
        Row: {
          id: string
          tenant_id: string
          role: 'gestor' | 'entregador'
          full_name: string
          phone: string | null
          vehicle_plate: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          tenant_id: string
          role: 'gestor' | 'entregador'
          full_name: string
          phone?: string | null
          vehicle_plate?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          tenant_id?: string
          role?: 'gestor' | 'entregador'
          full_name?: string
          phone?: string | null
          vehicle_plate?: string | null
          avatar_url?: string | null
          updated_at?: string
        }
      }
      routes: {
        Row: {
          id: string
          tenant_id: string
          name: string
          delivery_date: string
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          name: string
          delivery_date: string
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          delivery_date?: string
          updated_at?: string
        }
      }
      deliveries: {
        Row: {
          id: string
          tenant_id: string
          route_id: string
          assigned_to: string | null
          sequence_number: number
          recipient_name: string
          recipient_phone: string | null
          address: string
          city: string
          state: string | null
          zip_code: string | null
          latitude: number | null
          longitude: number | null
          notes: string | null
          status: 'pending' | 'in_transit' | 'delivered' | 'failed'
          delivered_at: string | null
          failed_reason: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tenant_id: string
          route_id: string
          assigned_to?: string | null
          sequence_number?: number
          recipient_name: string
          recipient_phone?: string | null
          address: string
          city: string
          state?: string | null
          zip_code?: string | null
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          status?: 'pending' | 'in_transit' | 'delivered' | 'failed'
          delivered_at?: string | null
          failed_reason?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          sequence_number?: number
          recipient_name?: string
          recipient_phone?: string | null
          address?: string
          city?: string
          state?: string | null
          zip_code?: string | null
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          status?: 'pending' | 'in_transit' | 'delivered' | 'failed'
          delivered_at?: string | null
          failed_reason?: string | null
          updated_at?: string
        }
      }
      route_assignments: {
        Row: {
          id: string
          route_id: string
          entregador_id: string
          tenant_id: string
          assigned_at: string
        }
        Insert: {
          id?: string
          route_id: string
          entregador_id: string
          tenant_id: string
          assigned_at?: string
        }
        Update: {
          assigned_at?: string
        }
      }
    }
    Views: Record<string, never>
    Functions: {
      auth_tenant_id: {
        Args: Record<string, never>
        Returns: string
      }
      auth_role: {
        Args: Record<string, never>
        Returns: string
      }
    }
    Enums: Record<string, never>
  }
}

// Convenience types
export type Tenant = Database['public']['Tables']['tenants']['Row']
export type Profile = Database['public']['Tables']['profiles']['Row']
export type Route = Database['public']['Tables']['routes']['Row']
export type Delivery = Database['public']['Tables']['deliveries']['Row']
export type RouteAssignment = Database['public']['Tables']['route_assignments']['Row']
export type DeliveryStatus = Delivery['status']
export type UserRole = Profile['role']
