import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface Prize {
  name: string;
  type: string;
  value: number;
  weight: number;
  emoji: string;
}

const PRIZES: Prize[] = [
  { name: '10 Coins', type: 'coins', value: 10, weight: 30, emoji: '🪙' },
  { name: '25 Coins', type: 'coins', value: 25, weight: 20, emoji: '💰' },
  { name: '50 Coins', type: 'coins', value: 50, weight: 15, emoji: '💎' },
  { name: '100 Coins', type: 'coins', value: 100, weight: 10, emoji: '👑' },
  { name: 'Free Spin', type: 'free_spin', value: 1, weight: 15, emoji: '🎰' },
  { name: 'Jackpot 500', type: 'coins', value: 500, weight: 5, emoji: '🏆' },
  { name: 'Better Luck', type: 'nothing', value: 0, weight: 5, emoji: '😢' },
];

const SPIN_COST = 5;

function selectRandomPrize(): Prize {
  const totalWeight = PRIZES.reduce((sum, prize) => sum + prize.weight, 0);
  let random = Math.random() * totalWeight;

  for (const prize of PRIZES) {
    random -= prize.weight;
    if (random <= 0) {
      return prize;
    }
  }

  return PRIZES[0];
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
    const authHeader = req.headers.get('Authorization')!;
    
    const supabase = createClient(supabaseUrl, supabaseKey);
    const supabaseClient = createClient(supabaseUrl, supabaseKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const { telegram_id, use_free_spin } = await req.json();

    const { data: userData, error: fetchError } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', telegram_id)
      .maybeSingle();

    if (fetchError || !userData) {
      return new Response(
        JSON.stringify({ error: 'User not found' }),
        {
          status: 404,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const usingFreeSpin = use_free_spin && userData.free_spins > 0;
    
    if (!usingFreeSpin && userData.coin_balance < SPIN_COST) {
      return new Response(
        JSON.stringify({ error: 'Insufficient coins' }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const prize = selectRandomPrize();
    
    let newCoinBalance = userData.coin_balance;
    let newFreeSpins = userData.free_spins;
    
    if (usingFreeSpin) {
      newFreeSpins -= 1;
    } else {
      newCoinBalance -= SPIN_COST;
    }
    
    if (prize.type === 'coins') {
      newCoinBalance += prize.value;
    } else if (prize.type === 'free_spin') {
      newFreeSpins += prize.value;
    }

    await supabase
      .from('users')
      .update({
        coin_balance: newCoinBalance,
        free_spins: newFreeSpins,
        last_active: new Date().toISOString(),
      })
      .eq('telegram_id', telegram_id);

    await supabase.from('spin_results').insert({
      user_id: userData.id,
      cost: usingFreeSpin ? 0 : SPIN_COST,
      prize_won: prize.name,
      coins_won: prize.type === 'coins' ? prize.value : 0,
    });

    if (prize.type !== 'nothing') {
      await supabase.from('gifts').insert({
        user_id: userData.id,
        prize_name: prize.name,
        prize_type: prize.type,
        prize_value: prize.value,
      });
    }

    const costAmount = usingFreeSpin ? 0 : -SPIN_COST;
    await supabase.from('transactions').insert({
      user_id: userData.id,
      transaction_type: 'spin',
      amount: costAmount,
      description: `Spin result: ${prize.name}`,
    });

    if (prize.type === 'coins' && prize.value > 0) {
      await supabase.from('transactions').insert({
        user_id: userData.id,
        transaction_type: 'reward',
        amount: prize.value,
        description: `Won ${prize.name}`,
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        prize: {
          name: prize.name,
          type: prize.type,
          value: prize.value,
          emoji: prize.emoji,
        },
        new_balance: {
          coins: newCoinBalance,
          free_spins: newFreeSpins,
        },
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Spin error:', error);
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