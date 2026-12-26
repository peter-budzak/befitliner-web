// Clearing iphoneEntryNotice in the gym's website settings restores the Fitliner links and QR.
export function iphoneEntryHref(slug: string, locale: string, settings: Record<string, unknown>) {
  if (slug === "skfitko" && settings.iphoneEntryNotice === true)
    return `/g/skfitko/${locale}/iphone`;
}

// This promotion is shared with the app. Retire only the old web advertisement.
export function isOldAnnualOffer(slug: string, offer?: { title?: string; description?: string }) {
  return slug === "skfitko" && offer?.title === "9+3mesiace zadarmo" &&
    offer.description === "Kup si do konca mesiaca Ročnú permanentku len za 315€";
}
