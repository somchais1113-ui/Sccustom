// Public deployment URL and OAuth client ID. Neither is a secret.
export const HUB_CONFIG=Object.freeze({
  // Temporary QA: only the Vercel-protected branch alias uses the owner-only, read-only V9.
  bridgeUrl:(typeof location !== 'undefined' && location.origin === 'https://sccustom-git-feature-executive-realistic-qa-somchai-work.vercel.app') ? 'https://script.google.com/macros/s/AKfycbwIvwZ_GK7hx_w2hq4a28SccjgEmWlE-HPfeOfCx1dvZlLBzRUGGjSNg2_YkfiOtfsRNw/exec' : 'https://script.google.com/macros/s/AKfycbxXc7QDH3mmJIXpqs2nhV13za519_G7krzguwzBks7YkmdgcSjr6ONLZtcHZTe-udVbgA/exec',
  googleWebClientId:'718054462669-973fu478fg305cq1hbhpb4rh6fs3t6ci.apps.googleusercontent.com'
});
