export type ItemType = 'lost' | 'found';
export type ItemStatus = 'open' | 'returned' | 'hidden';
export type HoldingOption = 'with_me' | 'submitted';

export interface ItemComment {
  id: string;
  name: string;
  text: string;
  createdAt: string;
  studentId?: string;
}

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  holding: HoldingOption | '';
  place: string;
  department: string;
  photo: string;
  status: ItemStatus;
  createdAt: string;
  likes: number;
  liked: boolean;
  comments: ItemComment[];
  // Admin-only fields returned by adminList
  studentId?: string;
  flags?: number;
}

export interface ApiResponse {
  ok: boolean;
  error?: string;
  items?: Item[];
  isAdmin?: boolean;
}

export interface CreateItemPayload {
  code: string;
  type: ItemType;
  title: string;
  category: string;
  description: string;
  location: string;
  date: string;
  name: string;
  email: string;
  phone: string;
  pin: string;
  image: string;
  holding: HoldingOption | '';
  place: string;
  department: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

export interface FeedFilters {
  type: 'all' | ItemType;
  category: string;
  location: string;
  date: string;
  status: 'all' | 'open' | 'returned';
  search: string;
}
