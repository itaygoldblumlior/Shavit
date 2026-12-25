// "Shavit's brain": whether the iPhone's on-device Apple model is ready for Shavit to use.
// The status comes from ShavitDevice.brainStatus() (Foundation Models, iOS 26+).
const LABELS = {
  appleIntelligenceNotEnabled: 'Off: turn on Apple Intelligence',
  modelNotReady: 'Downloading…',
  deviceNotEligible: 'Not on this iPhone',
  osTooOld: 'Needs iOS 26 or later',
  notBuilt: 'Not in this build',
};
export function brainLabel(status) {
  if (!status) return '';
  if (status.status === 'ready') return 'Ready';
  return LABELS[status.reason] ?? 'Not available';
}
