// High precision cues come before the statistical baseline. A comment can
// mention something positive and still describe a blocker in another clause.
const risk =
  /\b(charged twice|two charges|double[ -]charg\w*|duplicate (?:charges?|payments?)|billed twice|data loss|lost (?:my |our )?data|locked out|order (?:nahi|nhi|nahin) (?:mila|aaya)|paise kat|paisa kat|login (?:nahi|nhi) ho)\b|नहीं मिला|पैसे कट|लॉगिन नहीं हो/;
const solved =
  /\b(no longer (?:crash\w*|freez\w*|blocked|fail\w*|slow|broken)|fixed now|resolved now|works? again|working again|issue (?:is )?(?:fixed|resolved)|stopped crashing|no more crashes|no longer (?:being )?(?:charged twice|double[ -]charged)|no more duplicate charges|ab sahi hai|theek ho gaya)\b|ठीक हो गया/;
const issue =
  /\b(can'?t|cannot|unable|error|fail(?:s|ed|ure)?|crash\w*|broken|blocked|freezes|unresponsive|not (?:great|helpful|good|fixed|resolved)|stopped working|won'?t|doesn'?t work|times? out|not working|stuck|slow|sluggish|nahi (?:chal|ho)|nhi (?:chal|ho))\b|नहीं (?:हो|चल)/;
const desire =
  /\b(would love|please|could you|need|want|would like|can you|wish|allow|chahiye|add|would be useful)\b|चाहिए/;
const positive =
  /\b(love|excellent|awesome|amazing|perfect|perfectly|great|fantastic|helpful|pasand|badhiya|works well|great job)\b|बहुत अच्छा/;
export function cues(value) {
  const t = value
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/\s+/g, " ");

  if (solved.test(t) && !/(?:\b(?:but|however|still|except)\b|लेकिन)/.test(t))
    return "Resolved";
  if (risk.test(t) || issue.test(t)) return "Issue";
  if (desire.test(t)) return "Request";
  if (positive.test(t)) return "Praise";
  return "";
}
export const urgent = (text) => risk.test(text);
export const actionable = (r) => !["Praise", "Resolved"].includes(r.intent);
export const additionalTopics = [
  [
    "Accessibility",
    /\b(subtitles?|captions?|screen readers?|accessibility|accessible|transcripts?|contrast)\b|उपशीर्षक/,
  ],
  [
    "Billing",
    /charged twice|two charges|billed twice|duplicate charge|paisa kat|double[ -]charg|paise kat|payment ho gaya|भुगतान|पैसे कट/,
  ],
  ["Account access", /लॉगिन|पासवर्ड/],
  [
    "Delivery",
    /order (?:nahi|nhi|nahin) (?:mila|aaya)|delivery|shipment|shipping/,
  ],
  ["Data protection", /lost (?:my |our )?data|data loss/],
];
