/*
  # Telegram Mini App Slot Game Schema

  1. New Tables
    - `users`
      - `id` (uuid, primary key) - Internal user ID
      - `telegram_id` (bigint, unique) - Telegram user ID
      - `username` (text) - Telegram username
      - `first_name` (text) - User's first name
      - `last_name` (text) - User's last name
      - `coin_balance` (integer) - Current coin balance
      - `free_spins` (integer) - Available free spins
      - `created_at` (timestamptz) - Account creation timestamp
      - `last_active` (timestamptz) - Last activity timestamp
    
    - `gifts`
      - `id` (uuid, primary key) - Gift record ID
      - `user_id` (uuid, foreign key) - Reference to users table
      - `prize_name` (text) - Name of the prize won
      - `prize_type` (text) - Type: 'coins', 'free_spin', 'gift_card', etc.
      - `prize_value` (integer) - Value of the prize
      - `won_at` (timestamptz) - Timestamp when prize was won
    
    - `transactions`
      - `id` (uuid, primary key) - Transaction ID
      - `user_id` (uuid, foreign key) - Reference to users table
      - `transaction_type` (text) - Type: 'spin', 'purchase', 'reward'
      - `amount` (integer) - Coin amount (negative for spending, positive for earning)
      - `description` (text) - Transaction description
      - `created_at` (timestamptz) - Transaction timestamp
    
    - `spin_results`
      - `id` (uuid, primary key) - Spin result ID
      - `user_id` (uuid, foreign key) - Reference to users table
      - `cost` (integer) - Cost of the spin
      - `prize_won` (text) - Prize that was won
      - `coins_won` (integer) - Coins won from this spin
      - `created_at` (timestamptz) - Spin timestamp

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
    
  3. Indexes
    - Add indexes on foreign keys and frequently queried columns
*/

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  telegram_id bigint UNIQUE NOT NULL,
  username text,
  first_name text,
  last_name text,
  coin_balance integer DEFAULT 100 NOT NULL,
  free_spins integer DEFAULT 3 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  last_active timestamptz DEFAULT now() NOT NULL
);

-- Gifts table
CREATE TABLE IF NOT EXISTS gifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  prize_name text NOT NULL,
  prize_type text NOT NULL,
  prize_value integer DEFAULT 0 NOT NULL,
  won_at timestamptz DEFAULT now() NOT NULL
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  transaction_type text NOT NULL,
  amount integer NOT NULL,
  description text,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Spin results table
CREATE TABLE IF NOT EXISTS spin_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  cost integer DEFAULT 5 NOT NULL,
  prize_won text NOT NULL,
  coins_won integer DEFAULT 0 NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE gifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE spin_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid()::text = id::text);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid()::text = id::text)
  WITH CHECK (auth.uid()::text = id::text);

-- RLS Policies for gifts table
CREATE POLICY "Users can view own gifts"
  ON gifts FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own gifts"
  ON gifts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for transactions table
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for spin_results table
CREATE POLICY "Users can view own spin results"
  ON spin_results FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own spin results"
  ON spin_results FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_gifts_user_id ON gifts(user_id);
CREATE INDEX IF NOT EXISTS idx_gifts_won_at ON gifts(won_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_spin_results_user_id ON spin_results(user_id);
CREATE INDEX IF NOT EXISTS idx_spin_results_created_at ON spin_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_telegram_id ON users(telegram_id);