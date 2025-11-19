import { User } from '../lib/supabase';
import { Coins, Ticket, User as UserIcon } from 'lucide-react';

interface UserStatsProps {
  user: User;
}

export const UserStats = ({ user }: UserStatsProps) => {
  return (
    <div className="w-full max-w-md mx-auto mb-6">
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white">
            <UserIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              {user.first_name} {user.last_name || ''}
            </h2>
            {user.username && (
              <p className="text-sm text-gray-500">@{user.username}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Coins className="w-5 h-5 text-yellow-700" />
              <span className="text-sm font-semibold text-yellow-800">Coins</span>
            </div>
            <div className="text-3xl font-bold text-yellow-900">
              {user.coin_balance}
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-100 to-green-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Ticket className="w-5 h-5 text-green-700" />
              <span className="text-sm font-semibold text-green-800">Free Spins</span>
            </div>
            <div className="text-3xl font-bold text-green-900">
              {user.free_spins}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
