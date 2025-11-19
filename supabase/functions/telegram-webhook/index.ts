import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface TelegramUpdate {
  message?: {
    from: {
      id: number;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
    text?: string;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const update: TelegramUpdate = await req.json();

    if (update.message?.from) {
      const { id, username, first_name, last_name } = update.message.from;

      const { data: existingUser } = await supabase
        .from('users')
        .select('*')
        .eq('telegram_id', id)
        .maybeSingle();

      if (!existingUser) {
        await supabase.from('users').insert({
          telegram_id: id,
          username: username || null,
          first_name: first_name || null,
          last_name: last_name || null,
          coin_balance: 100,
          free_spins: 3,
        });

        console.log(`New user created: ${id}`);
      } else {
        await supabase
          .from('users')
          .update({ last_active: new Date().toISOString() })
          .eq('telegram_id', id);
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
      },
    });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});