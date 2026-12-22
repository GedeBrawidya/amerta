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
  resepsiTitle: string;
  resepsiInfo: string;
  mapsUrl: string;
  dressCodeColors: { hex: string; name: string }[];
  dressCodePhoto: string;
  liveStreamSchedule: string;
  liveStreamUrl: string;
  videoUrl: string;
  galleryPhotos: string[];
  closingQuote: string;
  closingQuoteSource: string;
  giftPhoto: string;
  bankAccountText: string;
  giftConfirmWaNumber?: string;
  backHref?: string;
  backLabel?: string;
  audioUrl?: string; // Opsional: URL file MP3 backsound
}
