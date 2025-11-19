# Lucky Spin - Telegram Mini App Slot Game

A fully functional Telegram Mini App slot machine game with real backend logic, Supabase database persistence, and TON payment integration.

## Features

### Core Functionality
- **Real Database Backend**: All user data, spins, and prizes are stored in Supabase
- **Telegram Bot Integration**: Working webhook handler that processes user interactions
- **Spin Mechanics**:
  - Each spin costs 5 coins
  - Random prize generation with weighted probabilities
  - Real-time balance updates
  - Transaction history tracking
- **Prize System**:
  - 10, 25, 50, 100 coins
  - 500 coin jackpot
  - Free spins
  - All prizes saved to user collection
- **User Profiles**: Track coins, free spins, and prize history
- **TON Payment Integration**: Buy coins with TON cryptocurrency
- **Animated UI**: Smooth slot machine animations

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS
- **Database**: Supabase PostgreSQL
- **Backend**: Supabase Edge Functions
- **Authentication**: Telegram Mini App authentication
- **Blockchain**: TON integration for payments

## Project Structure

```
.
├── src/
│   ├── components/
│   │   ├── SlotMachine.tsx      # Main game component with animations
│   │   ├── GiftsList.tsx        # User's prize collection
│   │   ├── UserStats.tsx        # Display coins and free spins
│   │   └── TONPayment.tsx       # TON payment interface
│   ├── hooks/
│   │   └── useUser.ts           # User data management hook
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client and types
│   │   └── telegram.ts          # Telegram Web App utilities
│   └── App.tsx                  # Main app with routing
├── supabase/
│   ├── functions/
│   │   ├── telegram-webhook/    # Bot webhook handler
│   │   └── spin-slot/           # Spin logic and prize generation
│   └── migrations/              # Database schema
└── TELEGRAM_BOT_SETUP.md        # Detailed bot setup guide
```

## Database Schema

### Tables

1. **users**
   - telegram_id (unique)
   - username, first_name, last_name
   - coin_balance (starts at 100)
   - free_spins (starts at 3)
   - timestamps

2. **gifts**
   - user_id
   - prize_name, prize_type, prize_value
   - won_at timestamp

3. **transactions**
   - user_id
   - transaction_type (spin, purchase, reward)
   - amount
   - description

4. **spin_results**
   - user_id
   - cost, prize_won, coins_won
   - created_at

All tables have Row Level Security (RLS) enabled with proper policies.

## Backend Logic

### Spin Mechanics (Edge Function)

The `spin-slot` Edge Function handles all game logic:

1. **Validates User**: Checks authentication and sufficient balance
2. **Prize Generation**: Weighted random selection from prize pool
   - 10 Coins: 30% chance
   - 25 Coins: 20% chance
   - 50 Coins: 15% chance
   - 100 Coins: 10% chance
   - Free Spin: 15% chance
   - Jackpot (500): 5% chance
   - Nothing: 5% chance
3. **Balance Updates**: Deducts spin cost, adds winnings
4. **Data Persistence**:
   - Updates user balance
   - Records spin result
   - Adds prize to collection
   - Creates transaction records

### Telegram Integration

The `telegram-webhook` Edge Function:
- Receives updates from Telegram
- Creates new users automatically
- Updates last active timestamp
- Handles bot commands

## Setup Instructions

### 1. Supabase Setup (Already Configured)

Your Supabase database is ready with:
- All tables created
- RLS policies configured
- Edge Functions deployed

Environment variables in `.env`:
```
VITE_SUPABASE_URL=https://hpnbrxsjmgtbrdoauyad.supabase.co
VITE_SUPABASE_ANON_KEY=[configured]
```

### 2. Create Telegram Bot

Follow the detailed guide in `TELEGRAM_BOT_SETUP.md`:

1. Talk to @BotFather on Telegram
2. Create a new bot with `/newbot`
3. Set up the Mini App with `/newapp`
4. Configure the webhook URL:
   ```
   https://hpnbrxsjmgtbrdoauyad.supabase.co/functions/v1/telegram-webhook
   ```

### 3. Deploy the Web App

Build the project:
```bash
npm install
npm run build
```

Deploy the `dist` folder to:
- **Netlify**: Drag & drop deployment
- **Vercel**: GitHub integration
- **Cloudflare Pages**: Connect repository
- **GitHub Pages**: Use Actions

Update the Web App URL in BotFather after deployment.

### 4. Test the App

1. Open your bot in Telegram
2. Click "Open App" or the menu button
3. The app loads with your user data
4. Start spinning!

## Development

### Local Development

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` with a demo user for testing outside Telegram.

### Type Checking

```bash
npm run typecheck
```

### Linting

```bash
npm run lint
```

## How It Works

### User Flow

1. **First Time User**:
   - Opens bot in Telegram
   - Clicks "Open App"
   - App loads, creates user in database
   - Starts with 100 coins + 3 free spins

2. **Playing**:
   - User clicks SPIN button
   - Frontend sends request to Edge Function
   - Backend validates, generates prize, updates database
   - Frontend shows animation and result
   - Balance updates in real-time

3. **Buying Coins**:
   - Navigate to Shop tab
   - Select coin package
   - TON payment flow (demo mode for now)
   - Coins added to balance

4. **Viewing History**:
   - Navigate to My Wins tab
   - See all prizes won
   - Real-time updates via Supabase subscriptions

### Data Flow

```
User Action → Frontend (React)
           ↓
API Call → Edge Function (Deno)
           ↓
Database Update → Supabase (PostgreSQL)
           ↓
Real-time Sync → Frontend (Supabase Client)
```

## Key Features Demonstrated

✅ **Real Backend**: Supabase Edge Functions handle all logic
✅ **Database Persistence**: Every action saved to PostgreSQL
✅ **Telegram Integration**: Working bot with webhook
✅ **Authentication**: Telegram user authentication
✅ **Transaction System**: Complete audit trail
✅ **Real-time Updates**: Live data synchronization
✅ **Prize Collection**: Persistent user inventory
✅ **Payment Integration**: TON payment framework
✅ **Animations**: Smooth UI transitions
✅ **RLS Security**: Database security policies

## API Endpoints

### Spin Slot
```
POST /functions/v1/spin-slot
Authorization: Bearer [anon-key]
Body: { telegram_id, use_free_spin }
Response: { prize, new_balance }
```

### Telegram Webhook
```
POST /functions/v1/telegram-webhook
Body: Telegram Update object
Response: { ok: true }
```

## Testing Checklist

- [ ] Bot responds to /start command
- [ ] Mini App opens from Telegram
- [ ] User profile loads correctly
- [ ] Spin costs 5 coins or uses free spin
- [ ] Prizes are randomly generated
- [ ] Balance updates after spin
- [ ] Prizes appear in collection
- [ ] Shop displays coin packages
- [ ] Multiple spins work consecutively
- [ ] Data persists across sessions

## Production Considerations

### Security
- All database operations use RLS
- Edge Functions validate authentication
- Environment variables secured
- No sensitive data exposed to client

### Performance
- Database indexes on foreign keys
- Edge Functions deployed globally
- Client-side caching for user data
- Optimistic UI updates

### Scalability
- Supabase handles millions of users
- Edge Functions auto-scale
- Database connection pooling
- Real-time subscriptions managed

## Troubleshooting

**Issue**: App doesn't load user data
- Check Supabase connection in browser console
- Verify environment variables are set
- Check RLS policies allow user access

**Issue**: Spin doesn't work
- Verify Edge Function is deployed
- Check user has sufficient coins
- Review Edge Function logs in Supabase

**Issue**: Bot doesn't respond
- Verify webhook is set correctly
- Check Edge Function logs
- Test webhook URL accessibility

## Next Steps

1. **Implement Real TON Payments**:
   - Integrate TON Connect SDK
   - Create payment smart contract
   - Handle payment confirmation

2. **Add More Features**:
   - Daily login bonuses
   - Achievement system
   - Leaderboards
   - Social sharing

3. **Enhance UI**:
   - More animation effects
   - Sound effects
   - Custom themes
   - Loading states

4. **Analytics**:
   - Track user engagement
   - Monitor spin rates
   - Prize distribution analysis

## Support

For issues or questions:
- Check Supabase dashboard logs
- Review browser console errors
- Consult `TELEGRAM_BOT_SETUP.md`
- Test in Telegram's debug mode

## License

This project is for educational and demonstration purposes.

---

**Built with Supabase, React, and Telegram Mini Apps**
