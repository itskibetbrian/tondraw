# Telegram Mini App Setup Guide

This guide will help you set up your Telegram bot and connect it to your Lucky Spin Mini App.

## Step 1: Create a Telegram Bot

1. Open Telegram and search for **@BotFather**
2. Start a chat and send the command: `/newbot`
3. Follow the prompts:
   - Choose a name for your bot (e.g., "Lucky Spin Game")
   - Choose a username (must end in 'bot', e.g., "luckyspingame_bot")
4. Save the **Bot Token** you receive (looks like: `1234567890:ABCdefGHIjklMNOpqrsTUVwxyz`)

## Step 2: Set Up the Mini App

1. Send the command to BotFather: `/newapp`
2. Select your bot from the list
3. Provide the following information:
   - **Title**: Lucky Spin
   - **Description**: Win coins, prizes, and free spins in this exciting slot game!
   - **Photo**: Upload a 640x360 image (create one with the slot machine theme)
   - **Demo GIF/Video**: Optional but recommended
   - **Web App URL**: Your deployed app URL (e.g., from Netlify, Vercel, etc.)
   - **Short name**: luckyspingame (this will be used in the URL)

## Step 3: Configure the Webhook

Your Telegram bot needs to receive updates when users interact with it. Set up the webhook:

1. Get your webhook URL: `https://hpnbrxsjmgtbrdoauyad.supabase.co/functions/v1/telegram-webhook`

2. Open this URL in your browser (replace YOUR_BOT_TOKEN with your actual token):
   ```
   https://api.telegram.org/botYOUR_BOT_TOKEN/setWebhook?url=https://hpnbrxsjmgtbrdoauyad.supabase.co/functions/v1/telegram-webhook
   ```

3. You should see a success response:
   ```json
   {"ok":true,"result":true,"description":"Webhook was set"}
   ```

## Step 4: Deploy Your Web App

1. Build the project:
   ```bash
   npm run build
   ```

2. Deploy the `dist` folder to a hosting service:
   - **Netlify**: Drag and drop the `dist` folder
   - **Vercel**: Connect your Git repository
   - **GitHub Pages**: Use GitHub Actions
   - **Cloudflare Pages**: Connect your repository

3. Once deployed, update the Web App URL in BotFather using `/newapp` or by editing the app

## Step 5: Test Your Mini App

1. Open your bot in Telegram
2. You should see a menu button or keyboard button that says "Open App" or similar
3. Click it to launch your Mini App
4. The app should load with your user data and 100 starting coins + 3 free spins

## Telegram Bot Commands

Add these commands to your bot using BotFather's `/setcommands`:

```
start - Start the bot and open Lucky Spin
play - Open the game
help - Get help and instructions
stats - View your statistics
```

## Important Notes

- The Mini App works best in the Telegram mobile app
- Desktop Telegram also supports Mini Apps
- For local testing, use a tunneling service like ngrok to expose your dev server
- The demo mode (when opened outside Telegram) uses a fake user for testing

## Troubleshooting

**Bot doesn't respond:**
- Check that the webhook is set correctly
- Verify the webhook URL is accessible
- Check Supabase Edge Function logs

**Mini App doesn't load:**
- Ensure the Web App URL is correct in BotFather
- Check that your deployed app is accessible
- Verify environment variables are set correctly

**User data not saving:**
- Check Supabase database connection
- Verify RLS policies are configured
- Check browser console for errors

## Next Steps

1. Customize the prizes in the Edge Function
2. Implement real TON payment integration
3. Add more game features
4. Promote your bot in Telegram channels

## Support

For issues with:
- **Supabase**: Check the Supabase dashboard logs
- **Telegram Bot**: Contact @BotSupport on Telegram
- **Web App**: Check browser console and network tab
