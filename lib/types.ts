export type ProductStyle = string;

export interface ProductStyleItem {
  value: string;
  label: string;
  group?: string;
}

export const PRODUCT_STYLES: ProductStyleItem[] = [
  { value: "luxury", label: "Luxury" },
  { value: "clean", label: "Clean" },
  { value: "jawa", label: "Style Jawa", group: "Daerah" },
  { value: "bali", label: "Style Bali", group: "Daerah" },
  { value: "custom", label: "Custom" },
];

export interface ProductMedia {
  type: "image" | "video";
  url: string;
  alt?: string;
}

export interface Product {
  id: string;
  nama: string;
  slug: string;
  gaya: ProductStyle[];
  harga: number;
  harga_promo: number | null;
  promo_aktif: boolean;
  promo_mulai: string | null;
  promo_selesai: string | null;
  label_promo: string | null;
  featured_promo: boolean;
  jumlah_terjual: number;
  override_best_seller: boolean;
  media: ProductMedia[];
  deskripsi: string;
  fitur: string[];
  link_demo: string;
  status: "draft" | "published";
  urutan: number;
  created_at: string;
  updated_at: string;
}

export interface KeunggulanItem {
  key: string;
  label: string;
  value: string;
  description: string;
}

export interface SiteSettings {
  id: string;
  tagline: string;
  hero_type: "image" | "video";
  hero_media_url: string;
  hero_poster_url: string;
  hero_headline: string;
  hero_subheadline: string;
  hero_scroll_label: string;
  whatsapp_number: string;
  cta_navbar_text: string;
  cta_footer_text: string;
  cta_modal_text: string;
  wa_template_general: string;
  wa_template_product: string;
  keunggulan_items: KeunggulanItem[];
  footer_cta_title: string;
  instagram_url: string;
  email: string;
  service_hours: string;
  copyright_text: string;
  updated_at: string;
  updated_by: string;
}

export interface ReviewItem {
  id: string;
  nama_pasangan: string;
  kota: string;
  tanggal_acara: string;
  rating: number;
  teks: string;
  foto_url: string | null;
  urutan: number;
  is_published: boolean;
  created_at: string;
}

export interface FaqItem {
  id: string;
  urutan: number;
  pertanyaan: string;
  jawaban: string;
  is_published: boolean;
  created_at: string;
}

export interface AdminLogItem {
  id: string;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_label: string;
  created_at: string;
}

export interface AnalyticsCounts {
  website_visits?: number;
  wa_clicks: number;
  detail_clicks: number;
  demo_clicks: number;
  filter_uses: number;
  top_products: { product_id: string; product_name: string; count: number }[];
  daily_visits?: { date: string; label: string; count: number }[];
  monthly_top_products?: { product_id: string; product_name: string; count: number }[];
}

export interface FeaturedProductEntry {
  product: Product;
  badgeType: "promo" | "best-seller" | "new";
}

export type PriceSortOption = "popular" | "newest" | "asc" | "desc";

export interface CatalogFilterState {
  styles: ProductStyle[];
  priceSort: PriceSortOption;
}

export interface ClientPhotoItem {
  url: string;
  caption?: string;
}

export type GuestSystemTier = "default" | "qr-checkin" | "dashboard-pro";

export type GuestCategory = "VIP" | "Keluarga" | "Sahabat" | "Reguler";

export interface GuestBoundDevice {
  device_id: string;
  user_agent?: string;
  bound_at: string;
  approved_via?: "first-open" | "owner-approval";
}

export type GuestAccessRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "expired";

export interface GuestAccessRequest {
  id: string;
  submission_id: string;
  guest_id: string;
  guest_name: string;
  request_code: string;
  device_id: string;
  device_label: string;
  status: GuestAccessRequestStatus;
  expires_at: string;
  created_at: string;
  resolved_at: string | null;
}

export type WaSendJobStatus = "queued" | "sending" | "sent" | "failed";

export interface WaSendJob {
  id: string;
  submission_id: string;
  guest_id: string;
  guest_name: string;
  phone: string;
  message: string;
  provider: string;
  status: WaSendJobStatus;
  attempts: number;
  max_attempts: number;
  scheduled_at: string;
  sent_at: string | null;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientGuestItem {
  id: string;
  name: string;
  phone: string;
  sent?: boolean;
  sent_at?: string | null;
  opened_at?: string | null;
  access_token?: string;
  bound_devices?: GuestBoundDevice[];
  qrCode?: string;
  category?: GuestCategory;
  tableNumber?: string;
  maxPax?: number;
  session?: string;
  checkedIn?: boolean;
  checkedInAt?: string | null;
  paxCheckedIn?: number;
  checkedInBy?: string;
  souvenirClaimed?: boolean;
  notes?: string;
}

export interface ClientSubmission {
  id: string;
  token: string;
  client_label: string;
  product_id: string;
  product_name: string;
  package_id?: string;
  package_name?: string;
  guest_system_tier?: GuestSystemTier;
  is_private_link?: boolean;
  allow_access_requests?: boolean;
  wa_invite_template?: string;
  operator_pin?: string;
  last_checkin_guest_id?: string | null;
  last_checkin_at?: string | null;
  max_photos: number;
  revisions_allowed: number;
  revisions_used: number;
  is_unlocked?: boolean;
  is_paused?: boolean;
  open_count?: number;
  active_months: number;
  published_at?: string | null;
  expires_at: string | null;
  client_slug: string;
  published_url: string;
  status: "pending" | "submitted";
  groom_name: string;
  bride_name: string;
  groom_parents: string;
  bride_parents: string;
  akad_info: string;
  resepsi_info: string;
  maps_url: string;
  opening_quote: string;
  love_story: string;
  music_note: string;
  extra_notes: string;
  whatsapp_number?: string;
  photos: ClientPhotoItem[];
  guests?: ClientGuestItem[];
  invitation_data?: Record<string, unknown>;
  created_at: string;
  submitted_at: string | null;
}

export interface InvitationWishItem {
  id: string;
  slug: string;
  submission_id?: string | null;
  name: string;
  attendance: string;
  guests: number;
  event_choice?: string | null;
  message: string;
  created_at: string;
}

export interface PortfolioItem {
  id: string;
  category: "guestbook-dashboard" | "website";
  title: string;
  cover_url: string;
  link_url: string;
  description: string;
  urutan: number;
}

export interface DemoMusicTrack {
  id: string;
  title: string;
  audio_url: string;
  style_keys: string[];
  created_at: string;
  updated_at: string;
}

export type PromoDiscountType = "percent" | "fixed";
export type PromoTargetType = "all" | "style" | "package";

export interface PromoCouponUsage {
  phone: string;
  client_label: string;
  used_at: string;
}

export interface PromoCoupon {
  id: string;
  code: string;
  title: string;
  discount_type: PromoDiscountType;
  discount_value: number;
  target_type: PromoTargetType;
  target_values: string[];
  starts_at: string | null;
  expires_at: string;
  is_active: boolean;
  popup_image_url?: string | null;
  used_records?: PromoCouponUsage[];
  created_at: string;
  updated_at: string;
}

export interface PublicPromoTeaser {
  id: string;
  title: string;
  discount_type: PromoDiscountType;
  discount_value: number;
  target_type: PromoTargetType;
  target_values: string[];
  expires_at: string;
  popup_image_url?: string | null;
}

export interface PublicSiteBundle {
  settings: SiteSettings;
  products: Product[];
  catalogStyles?: ProductStyleItem[];
  demoMusicTracks?: DemoMusicTrack[];
  activePromoTeaser?: PublicPromoTeaser | null;
  featured: {
    items: FeaturedProductEntry[];
    hasActivePromo: boolean;
  };
  reviews: ReviewItem[];
  faqs: FaqItem[];
  referenceTime: string;
}
