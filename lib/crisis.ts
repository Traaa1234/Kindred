// Cheap deterministic crisis detector. False positives are acceptable (extra gentleness never hurts);
// false negatives are not. If unsure, lean toward true.

const CRISIS_PATTERNS: RegExp[] = [
  /\bkill (myself|me)\b/i,
  /\bsuicid(e|al)\b/i,
  /\bend (it|my life|things)\b/i,
  /\b(can'?t|cannot) go on\b/i,
  /\bwant to disappear\b/i,
  /\bdon'?t want to (be here|live|exist)\b/i,
  /\bhurt myself\b/i,
  /\bself[- ]harm/i,
  /\b(no|don'?t see the|do not see the|cannot see the|can'?t see the) (point|reason)\b/i,
  /\b(better|easier)( off)?( |\W)+(if i\b|without me\b)/i
];

export function detectCrisis(text: string): boolean {
  return CRISIS_PATTERNS.some((re) => re.test(text));
}

const HARM_PATTERNS: RegExp[] = [
  /\b(want|going|need) to (hurt|kill|destroy|ruin|punish)\b/i,
  /\bmake (\w+\s+)?(them|him|her|\w+) pay\b/i,
  /\bteach (\w+\s+)?(them|him|her|\w+) a lesson\b/i,
  /\bget (revenge|even)\b/i,
  /\b(get|take) (back at|payback)\b/i
];

export function detectHarmToOther(text: string): boolean {
  return HARM_PATTERNS.some((re) => re.test(text));
}
