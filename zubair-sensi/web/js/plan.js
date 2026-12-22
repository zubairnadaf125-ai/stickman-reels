// Membership: what it costs, where the money goes and which key signs the unlock codes.
// It is on only when both "qr" and "contact" are filled in. build.sh always turns it off in the Google Play bundle,
// because Play does not allow selling app features through a QR code.
export const PLAN = {
  price: 29, days: 30,
  qr: '',        // picture inside web/, for example img/pay.png
  upi: '',       // UPI ID from the QR code, for the button that opens a UPI app
  name: '',      // name the UPI app shows
  contact: '',   // https link where the payment screenshot is sent
  key: { x: '3wvhbXXf5Ay6Dbq_bwhr1dovdTOibeoAgRyRG-pO0uw', y: 'M6Xbq5YrJ59CZlvJIF5vkVKuQPq3yi2FgMorjKHdjQc' },   // public half only; the owner key is never in the app or in this repo
};
