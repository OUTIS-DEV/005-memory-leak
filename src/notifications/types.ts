export type Category = 'mention' | 'comment' | 'deploy' | 'billing' | 'digest';

export type Notification = {
  id: string;
  userId: string;
  category: Category;
  title: string;
  body: string;
  link: string;
  createdAt: string;
  read: boolean;
};

export type User = {
  id: string;
  name: string;
  timeZone: string;
};

export type Preferences = {
  mutedCategories: Category[];
  timeZone: string;
};

export type FeedItem = {
  id: string;
  category: Category;
  title: string;
  preview: string;
  link: string;
  createdAt: string;
  createdAtLabel: string;
  read: boolean;
};

export type Feed = {
  userId: string;
  unreadCount: number;
  total: number;
  items: FeedItem[];
};

export type NewNotification = Pick<Notification, 'userId' | 'category' | 'title' | 'body' | 'link'>;
