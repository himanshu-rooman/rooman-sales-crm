/* Page configuration.
   CRM_URL: approved destination for the "Open CRM" link.
   BOOKING_URL: leave empty until Rooman approves a booking destination.
     Empty  -> primary CTA is "Try the CRM Tour" (jumps to the interactive demo).
     Set    -> primary CTA is "Book a Demo" and "Try the CRM Tour" becomes the secondary CTA.
   EXTRA_FOOTER_LINKS: approved extra footer links as { label, href }. Empty by default. */
window.ROOMAN_CONFIG = {
  CRM_URL: "https://root.rooman.net/shell",
  BOOKING_URL: "",
  EXTRA_FOOTER_LINKS: []
};
