import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'

export type AppRole = 'customer' | 'wireman' | 'admin'

export interface Profile {
  id: string
  legacy_user_id: number | null
  business_name: string
  owner_name: string
  business_type: string
  meter_number: string | null
  email: string
  phone: string
  role: AppRole
  account_status: 'Pending' | 'Active' | 'Suspended'
  must_change_password: boolean
  created_at: string
}

export interface AuthContextValue {
  session: Session | null
  profile: Profile | null
  ready: boolean
  profileError: string | null
  refreshProfile: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
