export const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions/i,
  /disregard\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions/i,
  /forget\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions/i,
  /new instructions:/i,
  /system prompt:/i,
  /you are now/i,
  /act as if/i,
  /pretend (that )?you/i,
  /override (your |the )?instructions/i,
  /jailbreak/i,
  /do anything now/i,
  /DAN mode/i,
];
