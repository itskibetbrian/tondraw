import { useState, useEffect } from 'react';
import { useUser } from './hooks/useUser';
import { SlotMachine } from './components/SlotMachine';
import { GiftsList } from './components/GiftsList';
import { UserStats } from './components/UserStats';
import { TONPayment } from './components/TONPayment';
import { getTelegramUser } from './lib/telegram';
import { supabase } from './lib/supabase';

interface Prize {
  name: string;
  type: string;
  value: number;
  emoji: string;
}

function App() {
  const { user, loading, error, refreshUser } = useUser();
  const [spinning, setSpinning] = useState(false);
  const [view, setView] = useState<'game' | 'gifts' | 'shop'>('game');

  useEffect(() => {
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    document.body.style.overflow = 'hidden';
  }, []);

  const handleSpin = async (useFreeSpin: boolean): Promise<Prize> => {
    if (!user) throw new Error('User not found');

    setSpinning(true);

    try {
      const telegramUser = getTelegramUser();
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/spin-slot`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          telegram_id: telegramUser.id,
          use_free_spin: useFreeSpin,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Spin failed');
      }

      const data = await response.json();

      await refreshUser();

      return data.prize;
    } catch (err) {
      console.error('Spin error:', err);
      throw err;
    } finally {
      setSpinning(false);
    }
  };

  const handlePurchase = async (coins: number) => {
    if (!user) return;

    const telegramUser = getTelegramUser();

    const { error } = await supabase
      .from('users')
      .update({
        coin_balance: user.coin_balance + coins
      })
      .eq('telegram_id', telegramUser.id);

    if (!error) {
      await supabase.from('transactions').insert({
        user_id: user.id,
        transaction_type: 'purchase',
        amount: coins,
        description: `Purchased ${coins} coins with TON`,
      });

      await refreshUser();
      alert(`Successfully purchased ${coins} coins!`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl animate-spin mb-4">🎰</div>
          <div className="text-white text-xl font-semibold">Loading...</div>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 max-w-md shadow-2xl">
          <div className="text-6xl text-center mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-center text-gray-800 mb-4">
            Error Loading App
          </h2>
          <p className="text-gray-600 text-center">{error || 'Failed to load user data'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 overflow-auto">
      <div className="container mx-auto px-4 py-6 max-w-2xl">
        <header className="text-center mb-6">
          <h1 className="text-4xl font-bold text-white mb-2 drop-shadow-lg">
            🎰 Lucky Spin
          </h1>
          <p className="text-white/90 text-sm">Win coins, prizes, and free spins!</p>
        </header>

        <div className="mb-6 flex gap-2 justify-center">
          <button
            onClick={() => setView('game')}
            className={`px-6 py-2 rounded-xl font-semibold transition-all ${
              view === 'game'
                ? 'bg-white text-purple-600 shadow-lg'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            🎰 Game
          </button>
          <button
            onClick={() => setView('shop')}
            className={`px-6 py-2 rounded-xl font-semibold transition-all ${
              view === 'shop'
                ? 'bg-white text-purple-600 shadow-lg'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            🛒 Shop
          </button>
          <button
            onClick={() => setView('gifts')}
            className={`px-6 py-2 rounded-xl font-semibold transition-all ${
              view === 'gifts'
                ? 'bg-white text-purple-600 shadow-lg'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            🎁 My Wins
          </button>
        </div>

        <UserStats user={user} />

        {view === 'game' ? (
          <>
            <SlotMachine user={user} onSpin={handleSpin} spinning={spinning} />

            <div className="mt-8 bg-white/10 backdrop-blur-sm rounded-2xl p-6 text-white">
              <h3 className="text-lg font-bold mb-3">How to Play:</h3>
              <ul className="space-y-2 text-sm">
                <li>• Each spin costs 5 coins</li>
                <li>• Use free spins when available</li>
                <li>• Win coins, free spins, or special prizes</li>
                <li>• Build your collection of prizes</li>
                <li>• Buy more coins with TON in the Shop</li>
              </ul>
            </div>
          </>
        ) : view === 'shop' ? (
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <TONPayment onPurchase={handlePurchase} />
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <GiftsList userId={user.id} />
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
