import { useState } from 'react';
import { Wallet } from 'lucide-react';

interface TONPaymentProps {
  onPurchase: (amount: number) => void;
}

const COIN_PACKAGES = [
  { coins: 100, price: 1, label: 'Starter Pack' },
  { coins: 500, price: 4, label: 'Popular', highlight: true },
  { coins: 1000, price: 7, label: 'Best Value' },
  { coins: 5000, price: 30, label: 'Mega Pack' },
];

export const TONPayment = ({ onPurchase }: TONPaymentProps) => {
  const [selectedPackage, setSelectedPackage] = useState<number | null>(null);
  const [processing, setProcessing] = useState(false);

  const handlePurchase = async (packageIndex: number) => {
    setSelectedPackage(packageIndex);
    setProcessing(true);

    try {
      const pkg = COIN_PACKAGES[packageIndex];

      if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
        alert(`TON Payment Integration: ${pkg.price} TON for ${pkg.coins} coins\n\nThis will open TON wallet payment flow in production.`);
      } else {
        alert('TON payments are only available in Telegram Mini App');
      }

      setTimeout(() => {
        onPurchase(pkg.coins);
        setProcessing(false);
        setSelectedPackage(null);
      }, 2000);
    } catch (error) {
      console.error('Payment error:', error);
      alert('Payment failed. Please try again.');
      setProcessing(false);
      setSelectedPackage(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-bold text-gray-800">Buy Coins with TON</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {COIN_PACKAGES.map((pkg, index) => (
          <div
            key={index}
            className={`relative rounded-xl p-6 border-2 transition-all cursor-pointer ${
              pkg.highlight
                ? 'border-blue-500 bg-blue-50 shadow-lg'
                : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-md'
            } ${selectedPackage === index ? 'ring-4 ring-blue-300' : ''}`}
            onClick={() => !processing && handlePurchase(index)}
          >
            {pkg.highlight && (
              <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                <span className="bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                  {pkg.label}
                </span>
              </div>
            )}

            <div className="text-center">
              <div className="text-4xl mb-2">🪙</div>
              <div className="text-3xl font-bold text-gray-800 mb-1">
                {pkg.coins}
              </div>
              <div className="text-sm text-gray-500 mb-4">coins</div>

              <div className="flex items-center justify-center gap-2 mb-4">
                <div className="text-2xl font-bold text-blue-600">{pkg.price}</div>
                <div className="text-sm text-gray-600">TON</div>
              </div>

              {!pkg.highlight && pkg.label && (
                <div className="text-xs text-gray-500">{pkg.label}</div>
              )}
            </div>

            {processing && selectedPackage === index && (
              <div className="absolute inset-0 bg-white/80 rounded-xl flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin text-3xl mb-2">💎</div>
                  <div className="text-sm font-semibold text-gray-700">Processing...</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-blue-50 rounded-xl p-4 mt-6">
        <h4 className="font-semibold text-gray-800 mb-2">About TON Payments:</h4>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Secure blockchain-based payments</li>
          <li>• Instant coin delivery</li>
          <li>• Low transaction fees</li>
          <li>• Native Telegram integration</li>
        </ul>
      </div>
    </div>
  );
};
