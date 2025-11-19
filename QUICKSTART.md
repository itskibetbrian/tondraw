# Quick Start Guide - Get Your Bot Running in 15 Minutes

Follow these steps to deploy your Lucky Spin Telegram Mini App.

## Prerequisites

- Telegram account
- Hosting service account (Netlify, Vercel, or Cloudflare Pages - all free)
- 15 minutes of your time

## Step 1: Create Your Telegram Bot (3 minutes)

1. Open Telegram and search for **@BotFather**

2. Send command: `/newbot`

3. Choose a name: `Lucky Spin Game`

4. Choose a username: `yourname_luckyspin_bot` (must end with 'bot')

5. **SAVE YOUR BOT TOKEN** (looks like `1234567890:ABCdef...`)

## Step 2: Deploy Your Web App (5 minutes)

### Option A: Netlify (Easiest)

1. Go to [netlify.com](https://netlify.com)
2. Sign up / Log in
3. Drag and drop the `dist` folder from this project
4. Wait 30 seconds
5. Copy your URL (e.g., `https://your-app.netlify.app`)

### Option B: Vercel

1. Go to [vercel.com](https://vercel.com)
2. Sign up / Log in
3. Click "Add New" → "Project"
4. Upload the `dist` folder
5. Copy your URL

### Option C: Cloudflare Pages

1. Go to [pages.cloudflare.com](https://pages.cloudflare.com)
2. Create account
3. Create new project
4. Upload the `dist` folder
5. Copy your URL

## Step 3: Configure Your Bot (3 minutes)

1. Go back to @BotFather in Telegram

2. Send command: `/newapp`

3. Select your bot

4. Provide these details:
   - **Title**: `Lucky Spin`
   - **Description**: `Win coins, prizes, and free spins!`
   - **Photo**: Use a 640x360 image (or skip for now)
   - **Web App URL**: Your deployment URL from Step 2
   - **Short name**: `luckyspin` (must be lowercase, one word)

5. Done! BotFather will give you a link to test

## Step 4: Set Up the Webhook (2 minutes)

Your bot needs to know where to send updates. Open this URL in your browser:

```
https://api.telegram.org/bot[YOUR_BOT_TOKEN]/setWebhook?url=https://hpnbrxsjmgtbrdoauyad.supabase.co/functions/v1/telegram-webhook
```

**Replace `[YOUR_BOT_TOKEN]` with your actual bot token from Step 1**

Example:
```
https://api.telegram.org/bot1234567890:ABCdefGHI/setWebhook?url=https://hpnbrxsjmgtbrdoauyad.supabase.co/functions/v1/telegram-webhook
```

You should see:
```json
{"ok":true,"result":true,"description":"Webhook was set"}
```

## Step 5: Test Your Bot (2 minutes)

1. Open Telegram
2. Search for your bot (e.g., `@yourname_luckyspin_bot`)
3. Click "Start" or send `/start`
4. Click the menu button or "Open App"
5. **The app opens with 100 coins and 3 free spins!**
6. Click SPIN to play

## That's It!

You now have a **fully functional** Telegram Mini App with:
- ✅ Real database backend
- ✅ Working spins with real prizes
- ✅ Persistent user data
- ✅ Transaction history
- ✅ Prize collection

## Verify It's Working

### Test 1: Data Persistence
1. Spin a few times
2. Close the app
3. Reopen it from your bot
4. Your balance and prizes should be saved ✅

### Test 2: New User
1. Share your bot with a friend
2. They open it
3. They get 100 coins + 3 free spins
4. Their data is separate from yours ✅

### Test 3: Backend
1. Open browser DevTools (F12)
2. Go to Network tab
3. Spin the slot machine
4. See API calls to Supabase ✅

## Add Bot Commands (Optional)

Send to @BotFather: `/setcommands`

Then paste:
```
start - Start the bot
play - Open Lucky Spin game
help - Get help
```

## Share Your Bot

Send people this link format:
```
https://t.me/your_bot_username
```

Or use this button in group chats:
```
https://t.me/your_bot_username?start=game
```

## Troubleshooting

**App doesn't open:**
- Check your deployment URL is correct
- Verify the Web App URL in BotFather
- Try accessing the URL directly in your browser

**Bot doesn't respond:**
- Verify webhook is set (see Step 4)
- Check you used the correct bot token
- Visit the webhook URL to confirm it responds

**Data doesn't save:**
- Check browser console for errors
- Verify you're using the deployed version, not localhost
- Clear browser cache and try again

**Can't create bot:**
- Username must end with 'bot'
- Username must be unique
- Try a different name

## What Happens When Users Play?

1. User opens your bot → Telegram verifies them
2. User clicks "Open App" → Mini App loads
3. App reads Telegram user ID → Creates user in database
4. User starts with 100 coins + 3 free spins
5. User clicks SPIN → Request sent to backend
6. Backend processes spin:
   - Deducts 5 coins
   - Randomly selects prize
   - Updates balance
   - Saves prize to collection
   - Records transaction
7. App shows animation and result
8. User's data persists forever

## Next Steps

### Customize Prizes
Edit `supabase/functions/spin-slot/index.ts` line 16-24 to change prizes and odds.

### Add More Features
- Daily bonuses
- Referral system
- Leaderboards
- More game modes

### Implement TON Payments
Follow TON Connect documentation to enable real cryptocurrency payments.

### Monitor Your App
- Check Supabase dashboard for user stats
- View Edge Function logs
- Monitor database usage

## Cost

- **Supabase**: Free tier includes 500MB database, 2GB bandwidth
- **Hosting**: Netlify/Vercel/Cloudflare all have free tiers
- **Telegram**: Free, no API costs
- **Total**: $0 for small to medium traffic

## Support

Need help? Check these files:
- `README.md` - Complete documentation
- `TELEGRAM_BOT_SETUP.md` - Detailed bot setup
- `DEMO_VERIFICATION.md` - Proof it's working

---

**Congratulations! Your Telegram Mini App is live! 🎰**
