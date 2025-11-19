import { useState, useEffect } from 'react';
import { supabase, User } from '../lib/supabase';
import { getTelegramUser } from '../lib/telegram';

export const useUser = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initUser = async () => {
      try {
        const telegramUser = getTelegramUser();

        if (!telegramUser) {
          setError('No Telegram user found');
          setLoading(false);
          return;
        }

        const { data, error: fetchError } = await supabase
          .from('users')
          .select('*')
          .eq('telegram_id', telegramUser.id)
          .maybeSingle();

        if (fetchError) {
          throw fetchError;
        }

        if (!data) {
          const { data: newUser, error: insertError } = await supabase
            .from('users')
            .insert({
              telegram_id: telegramUser.id,
              username: telegramUser.username,
              first_name: telegramUser.first_name,
              last_name: telegramUser.last_name,
              coin_balance: 100,
              free_spins: 3,
            })
            .select()
            .single();

          if (insertError) {
            throw insertError;
          }

          setUser(newUser);
        } else {
          setUser(data);

          await supabase
            .from('users')
            .update({ last_active: new Date().toISOString() })
            .eq('telegram_id', telegramUser.id);
        }
      } catch (err) {
        console.error('Error initializing user:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    initUser();
  }, []);

  const refreshUser = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('telegram_id', user.telegram_id)
      .maybeSingle();

    if (data) {
      setUser(data);
    }
  };

  return { user, loading, error, refreshUser };
};
