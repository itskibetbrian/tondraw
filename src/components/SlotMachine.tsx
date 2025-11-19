import { useState } from 'react';
import { User } from '../lib/supabase';

interface Prize {
  name: string;
  type: string;
  value: number;
  emoji: string;
}

interface SlotMachineProps {
  user: User;
  onSpin: (useFreeSpin: boolean) => Promise<Prize>;
  spinning: boolean;
}

const SLOT_SYMBOLS = ['🪙', '💰', '💎', '👑', '🎰', '🏆', '😢'];

export const SlotMachine = ({ user, onSpin, spinning }: SlotMachineProps) => {
  const [result, setResult] = useState<Prize | null>(null);
  const [useFreeSpin, setUseFreeSpin] = useState(false);
  const [slots, setSlots] = useState([0, 0, 0]);
  const [animating, setAnimating] = useState(false);

  const handleSpin = async () => {
    if (spinning || animating) return;

    if (!useFreeSpin && user.coin_balance < 5) {
      alert('Insufficient coins! You need at least 5 coins to spin.');
      return;
    }

    if (useFreeSpin && user.free_spins < 1) {
      alert('No free spins available!');
      return;
    }

    setResult(null);
    setAnimating(true);

    const spinDuration = 2000;
    const intervalTime = 100;
    let elapsed = 0;

    const interval = setInterval(() => {
      setSlots([
        Math.floor(Math.random() * SLOT_SYMBOLS.length),
        Math.floor(Math.random() * SLOT_SYMBOLS.length),
        Math.floor(Math.random() * SLOT_SYMBOLS.length),
      ]);

      elapsed += intervalTime;

      if (elapsed >= spinDuration) {
        clearInterval(interval);
      }
    }, intervalTime);

    try {
      const prize = await onSpin(useFreeSpin);

      setTimeout(() => {
        const prizeIndex = SLOT_SYMBOLS.indexOf(prize.emoji);
        setSlots([prizeIndex, prizeIndex, prizeIndex]);
        setResult(prize);
        setAnimating(false);
      }, spinDuration);
    } catch (error) {
      console.error('Spin error:', error);
      setAnimating(false);
      clearInterval(interval);
      alert('Spin failed. Please try again.');
    }
  };

  const canSpin = !spinning && !animating && (user.coin_balance >= 5 || (useFreeSpin && user.free_spins > 0));

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-gradient-to-br from-yellow-400 via-orange-500 to-red-500 rounded-3xl p-8 shadow-2xl">
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 mb-6">
          <div className="flex justify-center items-center gap-4 mb-8">
            {slots.map((slotIndex, i) => (
              <div
                key={i}
                className={`w-24 h-24 bg-white rounded-xl flex items-center justify-center text-5xl shadow-lg transition-transform ${
                  animating ? 'animate-bounce' : ''
                }`}
              >
                {SLOT_SYMBOLS[slotIndex]}
              </div>
            ))}
          </div>

          {result && (
            <div className="text-center bg-white/20 backdrop-blur-sm rounded-xl p-4 mb-4 animate-pulse">
              <div className="text-4xl mb-2">{result.emoji}</div>
              <div className="text-white font-bold text-xl">{result.name}</div>
              {result.value > 0 && (
                <div className="text-yellow-200 text-lg">+{result.value} {result.type === 'coins' ? 'coins' : 'free spin'}</div>
              )}
            </div>
          )}
        </div>

        {user.free_spins > 0 && (
          <div className="flex items-center justify-center gap-2 mb-4 bg-white/10 backdrop-blur-sm rounded-xl p-3">
            <input
              type="checkbox"
              id="useFreeSpin"
              checked={useFreeSpin}
              onChange={(e) => setUseFreeSpin(e.target.checked)}
              disabled={spinning || animating}
              className="w-5 h-5 accent-green-500"
            />
            <label htmlFor="useFreeSpin" className="text-white font-semibold">
              Use Free Spin ({user.free_spins} available)
            </label>
          </div>
        )}

        <button
          onClick={handleSpin}
          disabled={!canSpin}
          className={`w-full py-4 rounded-xl font-bold text-xl transition-all transform ${
            canSpin
              ? 'bg-green-500 hover:bg-green-600 text-white shadow-lg hover:scale-105 active:scale-95'
              : 'bg-gray-400 text-gray-600 cursor-not-allowed'
          }`}
        >
          {spinning || animating ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-spin">🎰</span> Spinning...
            </span>
          ) : useFreeSpin ? (
            '🎁 SPIN FREE'
          ) : (
            `🎰 SPIN (5 coins)`
          )}
        </button>

        {!canSpin && user.coin_balance < 5 && user.free_spins === 0 && (
          <p className="text-center text-white/80 text-sm mt-3">
            Need more coins or free spins!
          </p>
        )}
      </div>
    </div>
  );
};
