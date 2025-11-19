import { useState, useEffect } from 'react';
import { Gift, supabase } from '../lib/supabase';
import { Gift as GiftIcon } from 'lucide-react';

interface GiftsListProps {
  userId: string;
}

export const GiftsList = ({ userId }: GiftsListProps) => {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGifts = async () => {
      const { data, error } = await supabase
        .from('gifts')
        .select('*')
        .eq('user_id', userId)
        .order('won_at', { ascending: false })
        .limit(50);

      if (!error && data) {
        setGifts(data);
      }

      setLoading(false);
    };

    fetchGifts();

    const channel = supabase
      .channel('gifts_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'gifts',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          setGifts((prev) => [payload.new as Gift, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  const getPrizeEmoji = (prizeName: string) => {
    if (prizeName.includes('10')) return '🪙';
    if (prizeName.includes('25')) return '💰';
    if (prizeName.includes('50')) return '💎';
    if (prizeName.includes('100')) return '👑';
    if (prizeName.includes('500')) return '🏆';
    if (prizeName.includes('Free')) return '🎰';
    return '🎁';
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin text-4xl">🎰</div>
        <p className="text-gray-600 mt-2">Loading your wins...</p>
      </div>
    );
  }

  if (gifts.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-2xl">
        <GiftIcon className="w-16 h-16 mx-auto text-gray-300 mb-4" />
        <p className="text-gray-500 text-lg">No prizes won yet</p>
        <p className="text-gray-400 text-sm mt-2">Start spinning to win prizes!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
        <GiftIcon className="w-6 h-6" />
        My Wins ({gifts.length})
      </h3>
      <div className="max-h-96 overflow-y-auto space-y-2">
        {gifts.map((gift) => (
          <div
            key={gift.id}
            className="bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl p-4 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-3">
              <div className="text-3xl">{getPrizeEmoji(gift.prize_name)}</div>
              <div>
                <div className="font-semibold text-gray-800">{gift.prize_name}</div>
                <div className="text-xs text-gray-500">
                  {new Date(gift.won_at).toLocaleString()}
                </div>
              </div>
            </div>
            {gift.prize_value > 0 && (
              <div className="text-right">
                <div className="text-lg font-bold text-green-600">
                  +{gift.prize_value}
                </div>
                <div className="text-xs text-gray-500 capitalize">{gift.prize_type}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
