import { AtSign, Heart, MessageCircle, MessagesSquare, Search, Sparkles, Users } from 'lucide-react';
import type { CategoryId } from '../../types/instagram';

export const CATEGORIES: { id: CategoryId; label: string; icon: typeof Heart }[] = [
  { id: 'messages', label: 'Messages', icon: MessagesSquare },
  { id: 'connections', label: 'Followers and following', icon: Users },
  { id: 'likes', label: 'Likes', icon: Heart },
  { id: 'comments', label: 'Comments', icon: MessageCircle },
  { id: 'stories', label: 'Stories', icon: Sparkles },
  { id: 'searches', label: 'Search history', icon: Search },
  { id: 'other', label: 'Other activity', icon: AtSign },
];
