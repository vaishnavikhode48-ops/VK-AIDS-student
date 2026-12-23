import { Heart, MapPin, MessageCircle, Share2, Clock, CheckCircle2 } from 'lucide-react';
import { Item } from '../types';
import { formatTimeAgo } from '../lib/utils';
import { ItemPhoto } from './ItemPhoto';

interface FeedCardProps {
  item: Item;
  likingId: string | null;
  onLike: (item: Item) => void;
  onOpenDetails: (item: Item, focusComment?: boolean) => void;
  onShare: (item: Item) => void;
}

export function FeedCard({ item, likingId, onLike, onOpenDetails, onShare }: FeedCardProps) {
  const isLost = item.type === 'lost';
  const isReturned = item.status === 'returned';
  const isLiking = likingId === item.id;

  return (
    <article className="bg-white rounded-3xl overflow-hidden shadow-card hover:shadow-soft transition-shadow duration-200 flex flex-col">
      <button
        type="button"
        onClick={() => onOpenDetails(item, false)}
        className="relative block w-full text-left aspect-[4/3] overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#4C7594] group"
        aria-label={`View details for ${item.title}`}
      >
        <ItemPhoto
          src={item.photo}
          alt={item.title}
          category={item.category}
          type={item.type}
          className="w-full h-full"
          imgClassName="group-hover:scale-[1.03] transition-transform duration-300"
          iconSize={40}
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/30 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold shadow-sm ${
              isLost
                ? 'bg-[#3B5F7A] text-white'
                : 'bg-[#D66A4F] text-white'
            }`}
          >
            {isLost ? 'Lost' : 'Found'}
          </span>
          {isReturned && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#2A8562] text-white shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Returned</span>
            </span>
          )}
        </div>
      </button>

      <div className="p-4 flex-1 flex flex-col">
        <button
          type="button"
          onClick={() => onOpenDetails(item, false)}
          className="text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C7594] rounded-lg"
        >
          <h3 className="text-[16px] font-semibold text-[#1C2A36] leading-snug line-clamp-2 group-hover:text-[#3B5F7A] transition-colors">
            {item.title}
          </h3>
        </button>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#4E6273]">
          <span className="inline-flex items-center gap-1 min-w-0">
            <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
            <span className="truncate">{item.location || 'Campus'}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[#64748B]">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>{formatTimeAgo(item.createdAt)}</span>
          </span>
        </div>

        <div className="mt-auto pt-3.5">
          <div className="pt-2.5 border-t border-[#1C2A36]/7 flex items-center justify-between gap-1">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                disabled={isLiking}
                onClick={() => onLike(item)}
                aria-label={item.liked ? 'Unlike post' : 'Like post'}
                aria-pressed={item.liked}
                className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                  item.liked
                    ? 'text-[#C25A3F] bg-[#FDF1ED]'
                    : 'text-[#4E6273] hover:bg-[#F1F5F8]'
                }`}
              >
                <Heart
                  className="w-4 h-4 shrink-0"
                  fill={item.liked ? 'currentColor' : 'none'}
                />
                <span className="tabular-nums">{item.likes}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenDetails(item, true)}
                aria-label={`Comments (${item.comments.length})`}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#4E6273] hover:bg-[#F1F5F8] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">{item.comments.length}</span>
              </button>

              <button
                type="button"
                onClick={() => onShare(item)}
                aria-label="Share item link"
                className="min-h-[44px] min-w-[44px] px-2 rounded-xl inline-flex items-center justify-center text-[#4E6273] hover:bg-[#F1F5F8] transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4 shrink-0" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenDetails(item, false)}
              className="min-h-[44px] px-3.5 rounded-xl text-xs font-semibold text-[#3B5F7A] bg-[#ECF2F6] hover:bg-[#DCE7EF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
