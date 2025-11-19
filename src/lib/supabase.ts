import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface User {
  id: string;
  telegram_id: number;
  username?: string;
  first_name?: string;
  last_name?: string;
  coin_balance: number;
  free_spins: number;
  created_at: string;
  last_active: string;
}

export interface Gift {
  id: string;
  user_id: string;
  prize_name: string;
  prize_type: string;
  prize_value: number;
  won_at: string;
}

export interface SpinResult {
  id: string;
  user_id: string;
  cost: number;
  prize_won: string;
  coins_won: number;
  created_at: string;
}
