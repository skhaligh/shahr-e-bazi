// Site settings.
export const CONFIG = {
  // Where kids' ideas are sent: the URL of the Cloudflare Worker in worker/ (see README, "Feedback inbox").
  // While this is empty, ideas are kept safely on the device and sent the first time the page
  // opens after the address is filled in.
  feedbackEndpoint: 'https://shahr-e-bazi-feedback.s-mahdirazavi.workers.dev',
  version: '1.11.0',
};
