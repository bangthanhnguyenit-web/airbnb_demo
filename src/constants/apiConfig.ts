export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://airbnbnew.cybersoft.edu.vn';

export const ENV_CYBERSOFT_TOKEN = import.meta.env.VITE_CYBERSOFT_TOKEN || '';

export const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '4908043999-aji55mhm52daj5dpdhqvt72mtnmmmc70.apps.googleusercontent.com';

export const STORAGE_KEYS = {
  USER: 'airbnb_user',
  ACCESS_TOKEN: 'airbnb_access_token',
  CYBERSOFT_TOKEN: 'airbnb_cybersoft_token',
  WISHLIST: 'airbnb_wishlist',
  CURRENCY: 'airbnb_currency',
  GOOGLE_ACCOUNTS: 'airbnb_google_accounts',
  PAYMENT_RECEIPTS: 'airbnb_payment_receipts',
  BOOKING_STATUSES: 'airbnb_booking_statuses',
  HOST_PROFILES: 'airbnb_host_profiles',
  HOST_ONBOARDING_DRAFTS: 'airbnb_host_onboarding_drafts',
  HOST_POSTS: 'airbnb_host_posts',
  HOST_ACTIVITIES: 'airbnb_host_activities',
  HOST_LOCAL_ROOMS: 'airbnb_host_local_rooms',
  ROOM_OWNERS: 'airbnb_room_owners',
  ROOM_EXTRA_META: 'airbnb_room_extra_meta',
  HIDDEN_ROOM_IDS: 'airbnb_hidden_room_ids',
  ACTIVITY_BOOKINGS: 'airbnb_activity_bookings',
} as const;
