import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Home,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  WifiOff,
  X,
  AlertCircle,
  SearchX,
  ArrowRight,
  PackageSearch,
  HandHelping,
  ChevronRight,
} from 'lucide-react';
import { FeedFilters, Item, ItemType } from '../types';
import { CATEGORIES, ITEMS_PER_PAGE, LOCATIONS } from '../lib/constants';
import { formatTimeAgo, getGreeting } from '../lib/utils';
import { Wordmark } from './Brand';
import { ItemPhoto } from './ItemPhoto';
import { FeedCard } from './FeedCard';
import { FeedSkeleton } from './Overlays';

interface StudentViewProps {
  items: Item[];
  loading: boolean;
  refreshing: boolean;
  error: string;
  isOffline: boolean;
  likingId: string | null;
  activeTab: 'home' | 'returned';
  onTabChange: (tab: 'home' | 'returned') => void;
  onRefresh: () => void;
  onLogout: () => void;
  onOpenReport: (type: ItemType) => void;
  onOpenDetails: (item: Item, focusComment?: boolean) => void;
  onLike: (item: Item) => void;
  onShare: (item: Item) => void;
}

const DEFAULT_FILTERS: FeedFilters = {
  type: 'all',
  category: '',
  location: '',
  date: '',
  status: 'all',
  search: '',
};

export function StudentView({
  items,
  loading,
  refreshing,
  error,
  isOffline,
  likingId,
  activeTab,
  onTabChange,
  onRefresh,
  onLogout,
  onOpenReport,
  onOpenDetails,
  onLike,
  onShare,
}: StudentViewProps) {
  const [filters, setFilters] = useState<FeedFilters>(DEFAULT_FILTERS);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  const [scrolled, setScrolled] = useState(false);
  const [showMoreFilters, setShowMoreFilters] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrolled(window.scrollY > 96);
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Reset pagination when filters or tab change
  useEffect(() => {
    setVisibleCount(ITEMS_PER_PAGE);
  }, [filters, activeTab]);

  const effectiveStatus = activeTab === 'returned' ? 'returned' : filters.status;

  const latestItems = useMemo(
    () => items.filter((item) => item.status === 'open').slice(0, 8),
    [items]
  );

  const filteredItems = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return items.filter((item) => {
      if (effectiveStatus !== 'all' && item.status !== effectiveStatus) return false;
      if (filters.type !== 'all' && item.type !== filters.type) return false;
      if (filters.category && item.category !== filters.category) return false;
      if (filters.location && item.location !== filters.location) return false;
      if (filters.date && item.date !== filters.date) return false;
      if (query) {
        const hay = `${item.title} ${item.description} ${item.location} ${item.category} ${item.place} ${item.department}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [items, filters, effectiveStatus]);

  const shownItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );

  const hasActiveFilters =
    filters.type !== 'all' ||
    Boolean(filters.category) ||
    Boolean(filters.location) ||
    Boolean(filters.date) ||
    (activeTab === 'home' && filters.status !== 'all') ||
    Boolean(filters.search.trim());

  const secondaryFilterCount = [
    filters.category,
    filters.location,
    filters.date,
    activeTab === 'home' && filters.status !== 'all' ? filters.status : '',
  ].filter(Boolean).length;

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleViewAll = () => {
    setFilters(DEFAULT_FILTERS);
    onTabChange('home');
    feedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCategoryClick = (category: string) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === category ? '' : category,
    }));
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] pb-24 md:pb-12">
      {/* Desktop Top Navigation Bar */}
      <header className="hidden md:block sticky top-0 z-30 glass-surface border-b border-[#1C2A36]/8">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              onTabChange('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C7594] rounded-xl"
            aria-label="Campus Lost & Found Home"
          >
            <Wordmark variant="dark" compact />
          </button>

          <nav className="flex items-center gap-6" aria-label="Main navigation">
            <button
              type="button"
              onClick={() => onTabChange('home')}
              className={`min-h-[44px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'home'
                  ? 'text-[#1C2A36] border-[#4C7594]'
                  : 'text-[#4E6273] border-transparent hover:text-[#1C2A36]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onTabChange('returned')}
              className={`min-h-[44px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'returned'
                  ? 'text-[#1C2A36] border-[#2A8562]'
                  : 'text-[#4E6273] border-transparent hover:text-[#1C2A36]'
              }`}
            >
              Returned
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="min-h-[44px] px-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#4E6273] hover:text-[#1C2A36] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#4E6273] hover:text-[#A9261C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={() => onOpenReport('lost')}
            className="min-h-[44px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Report item</span>
          </button>
        </div>
      </header>

      {/* Offline Banner */}
      {isOffline && (
        <div
          role="status"
          className="bg-[#FEF3C7] text-[#92400E] px-4 py-2.5 text-xs sm:text-sm font-medium flex items-center justify-center gap-2"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>You are offline. Showing the last loaded items.</span>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto md:px-6 md:pt-5">
        {/* Rounded Blue Header with Greeting & Search */}
        <section className="bg-gradient-to-br from-[#3B5F7A] via-[#4C7594] to-[#5881A1] text-white rounded-b-[28px] md:rounded-3xl px-4 pt-4 pb-6 md:px-8 md:py-7 shadow-soft">
          <div className="flex items-center justify-between gap-3 md:hidden mb-4">
            <Wordmark variant="light" compact />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                aria-label="Refresh feed"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl bg-white/12 hover:bg-white/22 text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-4.5 h-4.5 ${refreshing ? 'animate-spin' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onLogout}
                aria-label="Log out"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl bg-white/12 hover:bg-white/22 text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-balance">
                {activeTab === 'returned' ? 'Returned items' : getGreeting()}
              </h1>
              <p className="mt-1 text-sm text-white/85">
                {activeTab === 'returned'
                  ? 'Items already reunited with their owners on campus.'
                  : 'Find what you misplaced or help a fellow student get it back.'}
              </p>
            </div>

            <div className="w-full md:w-[380px] lg:w-[440px] relative shrink-0">
              <Search
                className="w-4.5 h-4.5 text-[#4E6273] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search items, places, or categories"
                aria-label="Search lost and found items"
                className="w-full min-h-[48px] pl-11 pr-11 rounded-2xl bg-white text-[#1C2A36] text-sm placeholder:text-[#64748B] shadow-sm focus:outline-none focus:ring-2 focus:ring-[#FAD0C2]"
              />
              {filters.search && (
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, search: '' }))}
                  aria-label="Clear search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-[#64748B] hover:bg-[#ECF2F6] hover:text-[#1C2A36] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Category Chips */}
        <section className="px-4 md:px-0 mt-4" aria-label="Filter by category">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, category: '' }))}
              className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                !filters.category
                  ? 'bg-[#1C2A36] text-white shadow-sm'
                  : 'bg-white text-[#4E6273] hover:bg-[#ECF2F6] shadow-xs'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((category) => {
              const active = filters.category === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryClick(category)}
                  className={`min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#4C7594] text-white shadow-sm'
                      : 'bg-white text-[#4E6273] hover:bg-[#ECF2F6] shadow-xs'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </section>

        {/* Side-by-Side "I Lost" & "I Found" Cards (smoothly shrink on scroll) */}
        {activeTab === 'home' && (
          <section
            className={`px-4 md:px-0 mt-4 transition-all duration-300 ease-out origin-top ${
              scrolled ? 'scale-[0.94] opacity-85' : 'scale-100 opacity-100'
            }`}
            aria-label="Quick report actions"
          >
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onOpenReport('lost')}
                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4C7594] to-[#3B5F7A] text-white p-4 sm:p-6 text-left shadow-card hover:shadow-soft active:scale-[0.985] transition-all cursor-pointer min-h-[112px] sm:min-h-[128px] flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/18 text-white shrink-0">
                    <PackageSearch className="w-5 h-5 sm:w-6 sm:h-6" />
                  </span>
                  <ArrowRight className="w-4.5 h-4.5 text-white/75 group-hover:translate-x-0.5 transition-transform shrink-0 mt-1" />
                </div>
                <div className="mt-3">
                  <span className="block text-base sm:text-xl font-bold tracking-tight leading-tight">
                    I Lost
                  </span>
                  <span className="block mt-0.5 text-xs sm:text-sm text-white/85 leading-snug">
                    Report a missing item
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onOpenReport('found')}
                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#E07A5F] to-[#C96045] text-white p-4 sm:p-6 text-left shadow-card hover:shadow-soft active:scale-[0.985] transition-all cursor-pointer min-h-[112px] sm:min-h-[128px] flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-white/20 text-white shrink-0">
                    <HandHelping className="w-5 h-5 sm:w-6 sm:h-6" />
                  </span>
                  <ArrowRight className="w-4.5 h-4.5 text-white/75 group-hover:translate-x-0.5 transition-transform shrink-0 mt-1" />
                </div>
                <div className="mt-3">
                  <span className="block text-base sm:text-xl font-bold tracking-tight leading-tight">
                    I Found
                  </span>
                  <span className="block mt-0.5 text-xs sm:text-sm text-white/90 leading-snug">
                    Post a found item
                  </span>
                </div>
              </button>
            </div>
          </section>
        )}

        {/* Latest Horizontal Thumbnail Strip */}
        {activeTab === 'home' && latestItems.length > 0 && (
          <section className="mt-6" aria-label="Latest open items">
            <div className="px-4 md:px-0 flex items-center justify-between gap-2 mb-3">
              <h2 className="text-lg font-semibold text-[#1C2A36] tracking-tight">Latest</h2>
              <button
                type="button"
                onClick={handleViewAll}
                className="inline-flex items-center gap-0.5 min-h-[44px] px-2 -mr-2 text-xs sm:text-sm font-semibold text-[#3B5F7A] hover:text-[#1C2A36] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>View all</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 md:px-0 flex gap-3 overflow-x-auto no-scrollbar pb-1">
              {latestItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenDetails(item, false)}
                  className="w-[144px] sm:w-[164px] shrink-0 bg-white rounded-2xl overflow-hidden shadow-card hover:shadow-soft transition-all text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C7594]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <ItemPhoto
                      src={item.photo}
                      alt={item.title}
                      category={item.category}
                      type={item.type}
                      className="w-full h-full"
                      imgClassName="group-hover:scale-105 transition-transform duration-300"
                      iconSize={26}
                    />
                    <span
                      className={`absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white ${
                        item.type === 'lost' ? 'bg-[#3B5F7A]' : 'bg-[#D66A4F]'
                      }`}
                    >
                      {item.type === 'lost' ? 'Lost' : 'Found'}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-semibold text-[#1C2A36] truncate">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#64748B] truncate">
                      {formatTimeAgo(item.createdAt)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Sticky Filter Bar */}
        <div
          ref={feedRef}
          className={`sticky top-0 md:top-16 z-20 mt-5 transition-shadow duration-200 ${
            scrolled
              ? 'glass-surface border-y border-[#1C2A36]/8 shadow-sm'
              : 'bg-[#F6F8FA]'
          }`}
        >
          <div className="px-4 md:px-0 py-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* All / Lost / Found Segmented Control */}
            <div className="inline-flex items-center p-1 rounded-2xl bg-[#E8EEF3] shrink-0" role="group" aria-label="Filter by post type">
              {(['all', 'lost', 'found'] as const).map((t) => {
                const active = filters.type === t;
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, type: t }))}
                    className={`min-h-[38px] px-3 sm:px-3.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      active
                        ? t === 'lost'
                          ? 'bg-[#3B5F7A] text-white shadow-xs'
                          : t === 'found'
                            ? 'bg-[#D66A4F] text-white shadow-xs'
                            : 'bg-white text-[#1C2A36] shadow-xs'
                        : 'text-[#4E6273] hover:text-[#1C2A36]'
                    }`}
                  >
                    {t === 'all' ? 'All' : t === 'lost' ? 'Lost' : 'Found'}
                  </button>
                );
              })}
            </div>

            {/* Mobile toggle for extra filters + Clear */}
            <div className="flex items-center gap-1.5 md:hidden">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[44px] px-2.5 text-xs font-medium text-[#C25A3F] cursor-pointer whitespace-nowrap"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowMoreFilters((prev) => !prev)}
                aria-expanded={showMoreFilters}
                className={`min-h-[44px] px-3.5 rounded-2xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  showMoreFilters || secondaryFilterCount > 0
                    ? 'bg-[#4C7594] text-white'
                    : 'bg-white text-[#1C2A36] shadow-xs'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters{secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}</span>
              </button>
            </div>

            {/* Desktop inline filter selects */}
            <div className="hidden md:flex items-center gap-2 flex-wrap">
              <select
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                aria-label="Filter by category"
                className="min-h-[40px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filters.location}
                onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
                aria-label="Filter by location"
                className="min-h-[40px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer"
              >
                <option value="">All locations</option>
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={filters.date}
                onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
                aria-label="Filter by date"
                className="min-h-[40px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594]"
              />

              {activeTab === 'home' && (
                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: e.target.value as FeedFilters['status'],
                    }))
                  }
                  aria-label="Filter by status"
                  className="min-h-[40px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] cursor-pointer"
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="returned">Returned</option>
                </select>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#C25A3F] hover:bg-[#FDF1ED] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Mobile Collapsible Filter Row */}
          {showMoreFilters && (
            <div className="md:hidden px-4 pb-3 pt-1 grid grid-cols-2 gap-2 border-t border-[#1C2A36]/6">
              <select
                value={filters.category}
                onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
                aria-label="Filter by category"
                className="min-h-[44px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594]"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={filters.location}
                onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value }))}
                aria-label="Filter by location"
                className="min-h-[44px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594]"
              >
                <option value="">All locations</option>
                {LOCATIONS.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={filters.date}
                onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
                aria-label="Filter by date"
                className="min-h-[44px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594]"
              />

              {activeTab === 'home' ? (
                <select
                  value={filters.status}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      status: e.target.value as FeedFilters['status'],
                    }))
                  }
                  aria-label="Filter by status"
                  className="min-h-[44px] px-3 rounded-xl bg-white text-xs font-medium text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594]"
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="returned">Returned</option>
                </select>
              ) : (
                <div className="min-h-[44px] px-3 rounded-xl bg-[#EAF5F0] text-[#1E6A4D] text-xs font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Returned only</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Feed Section */}
        <section className="px-4 md:px-0 mt-3" aria-label="Items feed">
          {!loading && !error && (
            <div className="flex items-center justify-between gap-2 mb-3 text-xs text-[#64748B]">
              <span>
                Showing <strong className="text-[#1C2A36] tabular-nums">{shownItems.length}</strong> of{' '}
                <strong className="text-[#1C2A36] tabular-nums">{filteredItems.length}</strong>{' '}
                {filteredItems.length === 1 ? 'post' : 'posts'}
              </span>
              {refreshing && <span className="text-[#4C7594] font-medium">Updating…</span>}
            </div>
          )}

          {loading ? (
            <FeedSkeleton count={6} />
          ) : error && items.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center shadow-card max-w-md mx-auto my-6">
              <div className="w-12 h-12 rounded-2xl bg-[#FDECEC] text-[#C0392B] flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1C2A36]">Couldn’t load posts</h3>
              <p className="mt-1.5 text-sm text-[#4E6273] leading-relaxed">{error}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="mt-5 min-h-[44px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : shownItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 sm:p-10 text-center shadow-card max-w-md mx-auto my-6">
              <div className="w-12 h-12 rounded-2xl bg-[#ECF2F6] text-[#4C7594] flex items-center justify-center mx-auto">
                <SearchX className="w-6 h-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[#1C2A36]">
                {hasActiveFilters
                  ? 'No items match your filters'
                  : activeTab === 'returned'
                    ? 'No returned items yet'
                    : 'No items posted yet'}
              </h3>
              <p className="mt-1.5 text-sm text-[#4E6273] leading-relaxed">
                {hasActiveFilters
                  ? 'Try clearing a filter or broadening your search.'
                  : activeTab === 'returned'
                    ? 'Once an item is marked as returned with its PIN, it will appear here.'
                    : 'Be the first to report a lost or found item on campus.'}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="min-h-[44px] px-4 rounded-2xl bg-[#ECF2F6] hover:bg-[#DCE7EF] text-[#3B5F7A] text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Clear filters
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenReport('lost')}
                  className="min-h-[44px] px-5 rounded-2xl bg-[#4C7594] hover:bg-[#3B5F7A] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Report an item
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {shownItems.map((item) => (
                  <FeedCard
                    key={item.id}
                    item={item}
                    likingId={likingId}
                    onLike={onLike}
                    onOpenDetails={onOpenDetails}
                    onShare={onShare}
                  />
                ))}
              </div>

              {filteredItems.length > shownItems.length && (
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + ITEMS_PER_PAGE)}
                    className="min-h-[48px] px-7 rounded-2xl bg-white hover:bg-[#ECF2F6] text-[#1C2A36] text-sm font-semibold shadow-card transition-colors cursor-pointer"
                  >
                    Load more ({filteredItems.length - shownItems.length} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Mobile Bottom Navigation Bar (Home, +, Returned) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-surface border-t border-[#1C2A36]/10 pb-safe"
        aria-label="Mobile navigation"
      >
        <div className="grid grid-cols-3 items-center h-16 px-2">
          <button
            type="button"
            onClick={() => {
              onTabChange('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer ${
              activeTab === 'home' ? 'text-[#3B5F7A] font-semibold' : 'text-[#64748B] font-medium'
            }`}
          >
            <Home className="w-5 h-5" />
            <span className="text-[11px] leading-none">Home</span>
          </button>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => onOpenReport('lost')}
              aria-label="Report lost or found item"
              className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#4C7594] to-[#3B5F7A] text-white shadow-soft flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="w-6 h-6" strokeWidth={2.4} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onTabChange('returned');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer ${
              activeTab === 'returned'
                ? 'text-[#1E6A4D] font-semibold'
                : 'text-[#64748B] font-medium'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-[11px] leading-none">Returned</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
