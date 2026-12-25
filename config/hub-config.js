// Public deployment URL and OAuth client ID. Neither is a secret.
export const HUB_CONFIG=Object.freeze({
  bridgeUrl:globalThis.location?.origin==="https://sccustom-git-feature-analytics-controlled-rollout-somchai-work.vercel.app"?"https://script.google.com/macros/s/AKfycbxkdsfyLA5izVqwFTdh2U9azwDxGRNLQ8FWTuS1_ACcAUrEUMulQC2_6d30-1oaTPDzow/exec":'https://script.google.com/macros/s/AKfycbxXc7QDH3mmJIXpqs2nhV13za519_G7krzguwzBks7YkmdgcSjr6ONLZtcHZTe-udVbgA/exec',
  googleWebClientId:'718054462669-973fu478fg305cq1hbhpb4rh6fs3t6ci.apps.googleusercontent.com'
});
