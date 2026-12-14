export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';

export const ENV_CYBERSOFT_TOKEN = import.meta.env.VITE_CYBERSOFT_TOKEN || '';

export const STORAGE_KEYS = {
  USER: 'airbnb_user',
  ACCESS_TOKEN: 'airbnb_access_token',
  CYBERSOFT_TOKEN: 'airbnb_cybersoft_token',
  WISHLIST: 'airbnb_wishlist',
  CURRENCY: 'airbnb_currency',
  PAYMENT_RECEIPTS: 'airbnb_payment_receipts',
  HOST_PROFILES: 'airbnb_host_profiles',
  HOST_POSTS: 'airbnb_host_posts',
  HOST_LOCAL_ROOMS: 'airbnb_host_local_rooms',
  ROOM_OWNERS: 'airbnb_room_owners',
  HIDDEN_ROOM_IDS: 'airbnb_hidden_room_ids',
  ACTIVITY_BOOKINGS: 'airbnb_activity_bookings',
} as const;
