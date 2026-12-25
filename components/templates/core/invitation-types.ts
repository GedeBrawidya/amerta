export interface GiftAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface GiftShippingAddress {
  recipientName: string;
  phone?: string;
  address: string;
}

export interface InvitationServerWish {
  id: string;
  name: string;
  attendance: string;
  guests: number;
  eventChoice?: string | null;
  message: string;
  createdAt: string;
}

export interface InvitationData {
  coupleTitle: string;
  monogram: string;
  guestName: string;
  eventDateLabel: string;
  eventLocationLabel: string;
  targetDateIso: string;
  coverPhoto: string;
  quote3Lines: string;
  quoteSource?: string;
  groomName: string;
  groomParents: string;
  groomPhoto: string;
  groomInstagram?: string;
  brideName: string;
  brideParents: string;
  bridePhoto: string;
  brideInstagram?: string;
  loveStories: { year: string; title: string; body: string; photo?: string }[];
  akadTitle: string;
  akadInfo: string;
  event1Enabled?: boolean;
  event1Date?: string;
  event1Time?: string;
  event1Venue?: string;
  event1Address?: string;
  resepsiTitle: string;
  resepsiInfo: string;
  event2Enabled?: boolean;
  event2Date?: string;
  event2Time?: string;
  event2Venue?: string;
  event2Address?: string;
  mapsUrl: string;
  dressCodeTitle?: string;
  dressCodeDescription?: string;
  dressCodeColors: { hex: string; name: string }[];
  dressCodePhoto: string;
  liveStreamSchedule: string;
  liveStreamUrl: string;
  videoUrl: string;
  galleryPhotos: string[];
  closingQuote: string;
  closingQuoteSource: string;
  closingGreeting?: string;
  closingHashtag?: string;
  giftPhoto: string;
  bankAccountText: string;
  giftAccounts?: GiftAccount[];
  giftShipping?: GiftShippingAddress;
  giftConfirmWaNumber?: string;
  backHref?: string;
  backLabel?: string;
  audioUrl?: string; // Opsional: URL file MP3 backsound
  emptyWhenBlank?: boolean; // Jika true (URL asli klien), jangan tampilkan data demo saat field kosong
  invitationSlug?: string; // Diisi pada undangan klien asli (`/[slug]`) untuk menyimpan RSVP & ucapan ke server
  initialWishes?: InvitationServerWish[];
}
