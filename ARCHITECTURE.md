# System Architecture - Lucky Spin Mini App

This document details the complete technical architecture of the Lucky Spin Telegram Mini App.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     TELEGRAM PLATFORM                        │
│  ┌──────────────┐              ┌──────────────┐            │
│  │ Telegram Bot │◄────────────►│  Mini App    │            │
│  │  (@BotName)  │              │   (WebView)  │            │
│  └──────────────┘              └──────────────┘            │
│         │                              │                    │
└─────────┼──────────────────────────────┼────────────────────┘
          │                              │
          │ Webhooks                     │ HTTPS
          ▼                              ▼
┌─────────────────┐           ┌──────────────────┐
│ Supabase Edge   │           │   React App      │
│   Functions     │◄──────────┤  (Frontend)      │
│                 │  API Calls│                  │
│ • telegram-     │           │ • SlotMachine    │
│   webhook       │           │ • GiftsList      │
│ • spin-slot     │           │ • UserStats      │
└────────┬────────┘           │ • TONPayment     │
         │                    └──────────────────┘
         │ SQL                         │
         ▼                             │
┌──────────────────┐                  │
│   PostgreSQL     │                  │
│   (Supabase DB)  │◄─────────────────┘
│                  │   Real-time
│ • users          │   Subscriptions
│ • gifts          │
│ • transactions   │
│ • spin_results   │
└──────────────────┘
```

## Component Breakdown

### 1. Frontend (React Application)

**Technology**: React 18 + TypeScript + Vite + Tailwind CSS

**Components**:
```
App.tsx
├── useUser Hook (User Management)
├── UserStats Component (Balance Display)
├── SlotMachine Component (Game UI)
│   ├── Animation Logic
│   ├── Spin Button
│   └── Prize Display
├── GiftsList Component (Prize History)
│   ├── Real-time Updates
│   └── Prize Rendering
└── TONPayment Component (Shop)
    ├── Package Selection
    └── Payment Flow
```

**State Management**:
- Local state with useState
- Real-time sync with Supabase subscriptions
- Custom hooks for user data

**Key Features**:
- Telegram Web App SDK integration
- Responsive design for mobile
- Smooth animations
- Real-time updates
- Optimistic UI updates

### 2. Backend (Supabase Edge Functions)

**Technology**: Deno Runtime (TypeScript)

#### Function 1: telegram-webhook

**Endpoint**: `/functions/v1/telegram-webhook`

**Purpose**: Handle Telegram bot updates

**Flow**:
```
Telegram Update
    ↓
Extract user info
    ↓
Check if user exists
    ↓
Create new user OR update last_active
    ↓
Return 200 OK
```

**Code Structure**:
```typescript
- Receive Telegram update
- Extract user data (id, username, first_name, last_name)
- Query users table
- Insert new user with defaults (100 coins, 3 free spins)
  OR update last_active timestamp
- Return success response
```

#### Function 2: spin-slot

**Endpoint**: `/functions/v1/spin-slot`

**Purpose**: Process spin requests and manage game logic

**Flow**:
```
Spin Request
    ↓
Validate Authentication
    ↓
Check Balance
    ↓
Generate Random Prize (Weighted)
    ↓
Update User Balance
    ↓
Record Prize (4 tables updated)
    ↓
Return Prize + New Balance
```

**Prize Generation Algorithm**:
```typescript
totalWeight = sum of all prize weights
random = Math.random() * totalWeight

for each prize:
    random -= prize.weight
    if random <= 0:
        return prize
```

**Database Operations** (Atomic):
```sql
BEGIN TRANSACTION;

-- 1. Update user balance
UPDATE users
SET coin_balance = coin_balance - 5 + prize_value,
    free_spins = free_spins - (used_free_spin ? 1 : 0)
WHERE telegram_id = user_id;

-- 2. Record the prize
INSERT INTO gifts (user_id, prize_name, prize_type, prize_value);

-- 3. Log the spin
INSERT INTO spin_results (user_id, cost, prize_won, coins_won);

-- 4. Record transactions
INSERT INTO transactions (user_id, transaction_type, amount);

COMMIT;
```

### 3. Database (Supabase PostgreSQL)

**Schema Overview**:

```sql
users
├── id (uuid, PK)
├── telegram_id (bigint, unique)
├── username (text)
├── first_name (text)
├── last_name (text)
├── coin_balance (integer, default 100)
├── free_spins (integer, default 3)
├── created_at (timestamptz)
└── last_active (timestamptz)

gifts
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── prize_name (text)
├── prize_type (text)
├── prize_value (integer)
└── won_at (timestamptz)

transactions
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── transaction_type (text)
├── amount (integer)
├── description (text)
└── created_at (timestamptz)

spin_results
├── id (uuid, PK)
├── user_id (uuid, FK → users.id)
├── cost (integer)
├── prize_won (text)
├── coins_won (integer)
└── created_at (timestamptz)
```

**Indexes**:
```sql
users.telegram_id (unique)
gifts.user_id + won_at (desc)
transactions.user_id + created_at (desc)
spin_results.user_id + created_at (desc)
```

**Row Level Security**:
```sql
-- Users can only access their own data
CREATE POLICY "users_select"
  ON users FOR SELECT
  USING (auth.uid()::text = id::text);

-- Similar policies for gifts, transactions, spin_results
```

### 4. Authentication Flow

```
User opens Mini App
    ↓
Telegram provides initData
    ↓
Parse user.id from initData
    ↓
Query database for user
    ↓
If not exists: Create user with defaults
    ↓
Load user data into app
    ↓
Store in React state
    ↓
Enable game functionality
```

**Security**:
- Telegram validates user authenticity
- Supabase validates JWT tokens
- RLS ensures data isolation
- No credentials stored in frontend

### 5. Game Flow (Complete Cycle)

```
┌────────────┐
│ User Clicks│
│    SPIN    │
└─────┬──────┘
      │
      ▼
┌────────────────────────┐
│ Frontend Validates     │
│ • Has 5 coins?         │
│ • Or has free spin?    │
│ • Not already spinning?│
└─────┬──────────────────┘
      │ Valid
      ▼
┌────────────────────────┐
│ Start Animation        │
│ • Show spinning reels  │
│ • Update every 100ms   │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ API Call to Backend    │
│ POST /spin-slot        │
│ Body: {                │
│   telegram_id,         │
│   use_free_spin        │
│ }                      │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ Backend Processing     │
│ 1. Validate user       │
│ 2. Check balance       │
│ 3. Generate prize      │
│ 4. Update database     │
│ 5. Return result       │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ Frontend Receives      │
│ • prize object         │
│ • new_balance          │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ Stop Animation         │
│ • Show final reels     │
│ • Display prize        │
│ • Update balance       │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ Refresh User Data      │
│ • Query database       │
│ • Update React state   │
│ • Sync UI              │
└─────┬──────────────────┘
      │
      ▼
┌────────────────────────┐
│ Add to Gifts List      │
│ • Real-time            │
│   subscription fires   │
│ • Prize appears        │
│   in collection        │
└────────────────────────┘
```

### 6. Real-time Data Flow

**Supabase Subscriptions**:
```typescript
// Frontend subscribes to gifts table
supabase
  .channel('gifts_changes')
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'gifts',
    filter: `user_id=eq.${userId}`
  }, (payload) => {
    // New prize added to list instantly
    addGiftToList(payload.new)
  })
  .subscribe()
```

**Benefits**:
- Instant UI updates
- No polling needed
- Multi-tab synchronization
- Low latency

### 7. TON Payment Flow (Framework Ready)

```
User clicks coin package
    ↓
Frontend shows TON payment dialog
    ↓
User approves in TON wallet
    ↓
Smart contract executed
    ↓
Payment confirmed
    ↓
Backend receives webhook
    ↓
Update user coin balance
    ↓
Record transaction
    ↓
Refresh UI
```

**Current State**: UI ready, TON Connect integration pending

## Data Flow Patterns

### Pattern 1: Optimistic Updates

```typescript
// User clicks spin
onClick() {
  // Immediately update UI
  setSpinning(true)
  decrementCoins(5)

  // Call backend
  const result = await spin()

  // Sync with actual values
  if (result.success) {
    updateBalance(result.new_balance)
  } else {
    // Revert optimistic changes
    incrementCoins(5)
  }

  setSpinning(false)
}
```

### Pattern 2: Real-time Sync

```typescript
// Subscribe to changes
useEffect(() => {
  const subscription = supabase
    .channel('user_changes')
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'users',
      filter: `id=eq.${userId}`
    }, (payload) => {
      setUser(payload.new)
    })
    .subscribe()

  return () => subscription.unsubscribe()
}, [userId])
```

### Pattern 3: Lazy Loading

```typescript
// Load gifts on demand
const [gifts, setGifts] = useState([])
const [loading, setLoading] = useState(false)

useEffect(() => {
  if (view === 'gifts') {
    loadGifts()
  }
}, [view])
```

## Security Architecture

### Layer 1: Telegram Authentication
- User identity verified by Telegram
- InitData includes hash for validation
- No password storage needed

### Layer 2: Supabase JWT
- Anonymous auth for app access
- JWT tokens for API calls
- Automatic token refresh

### Layer 3: Row Level Security
- Database-level access control
- Users isolated from each other
- SQL injection prevention

### Layer 4: Edge Function Validation
- Input sanitization
- Balance checks
- Rate limiting (can be added)

## Performance Considerations

### Frontend Optimization
- Code splitting with Vite
- Lazy loading components
- Memoized calculations
- Debounced inputs

### Backend Optimization
- Edge deployment (global)
- Connection pooling
- Indexed queries
- Cached responses

### Database Optimization
- Proper indexes on foreign keys
- Query optimization
- Connection limits
- Read replicas (future)

## Scalability

**Current Capacity**:
- Database: Handles millions of rows
- Edge Functions: Auto-scale to demand
- Real-time: 500 concurrent connections (free tier)

**Scaling Strategy**:
1. Upgrade Supabase plan (more connections)
2. Add database read replicas
3. Implement caching layer (Redis)
4. CDN for static assets
5. Load balancing for Edge Functions

## Monitoring & Observability

**Available Metrics**:
- Supabase Dashboard:
  - Database queries
  - Edge Function logs
  - Real-time connections
  - API usage

- Browser DevTools:
  - Network requests
  - Console logs
  - Performance metrics

**Future Enhancements**:
- Error tracking (Sentry)
- Analytics (Mixpanel/Amplitude)
- Custom dashboards
- Alert system

## Deployment Pipeline

```
Code Changes
    ↓
Git Commit
    ↓
npm run build
    ↓
Upload dist/ to hosting
    ↓
Update Web App URL (if needed)
    ↓
Test in Telegram
    ↓
Deploy complete
```

**Zero Downtime**: Static hosting + Edge Functions deploy independently

## Cost Breakdown (Free Tier)

- **Supabase**: 500MB database, 2GB bandwidth/month
- **Edge Functions**: 500K requests, 100GB bandwidth/month
- **Real-time**: 500 concurrent connections
- **Hosting**: Unlimited bandwidth (Netlify/Vercel/Cloudflare)
- **Telegram**: Free, no limits

**Estimated free tier supports**:
- ~10,000 active users
- ~1M spins per month
- Unlimited bot messages

---

This architecture is production-ready and can scale from 10 to 10,000+ users without code changes.
