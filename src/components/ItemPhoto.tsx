import { useState, useEffect } from 'react';
import {
  Backpack,
  BookOpen,
  CreditCard,
  KeyRound,
  Package,
  Shirt,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { isSafeHttpUrl } from '../lib/utils';

interface ItemPhotoProps {
  src?: string;
  alt: string;
  category: string;
  type: 'lost' | 'found';
  className?: string;
  imgClassName?: string;
  iconSize?: number;
}

function CategoryIcon({ category, size = 36 }: { category: string; size?: number }) {
  switch (category) {
    case 'Electronics':
      return <Smartphone size={size} strokeWidth={1.6} />;
    case 'ID Card':
      return <CreditCard size={size} strokeWidth={1.6} />;
    case 'Keys':
      return <KeyRound size={size} strokeWidth={1.6} />;
    case 'Wallet':
      return <Wallet size={size} strokeWidth={1.6} />;
    case 'Books':
      return <BookOpen size={size} strokeWidth={1.6} />;
    case 'Clothing':
      return <Shirt size={size} strokeWidth={1.6} />;
    case 'Bag':
      return <Backpack size={size} strokeWidth={1.6} />;
    default:
      return <Package size={size} strokeWidth={1.6} />;
  }
}

export function ItemPhoto({
  src,
  alt,
  category,
  type,
  className = '',
  imgClassName = '',
  iconSize = 36,
}: ItemPhotoProps) {
  const safeSrc = isSafeHttpUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 select-none ${
          type === 'found'
            ? 'bg-gradient-to-br from-[#FDF1ED] via-[#F9E3DC] to-[#F3D4C8] text-[#B84F36]'
            : 'bg-gradient-to-br from-[#EDF3F7] via-[#DFEAF2] to-[#D1E0EB] text-[#3B5F7A]'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <CategoryIcon category={category} size={iconSize} />
        {iconSize >= 28 && (
          <span className="text-xs font-medium opacity-80">{category || 'Item'}</span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#E9EEF3] ${className}`}>
      <img
        src={safeSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
