const L33T_MAP: Record<string, string> = {
	"0": "o",
	"1": "i",
	"3": "e",
	"4": "a",
	"5": "s",
	"6": "g",
	"7": "t",
	"8": "b",
	"9": "g",
	"@": "a",
	$: "s",
	"!": "i",
	"|": "i",
	"+": "t",
	"(": "c",
	"[": "c",
	"{": "c",
	"<": "c",
};

const UNICODE_CONFUSABLES: Record<string, string> = {
	"\u0430": "a", // а → a
	"\u0435": "e", // е → e
	"\u043E": "o", // о → o
	"\u0440": "p", // р → p
	"\u0441": "c", // с → c
	"\u0443": "y", // у → y
	"\u0445": "x", // х → x
	"\u041C": "m", // М → M
	"\u041D": "h", // Н → H
	"\u0410": "a", // А → A
	"\u0412": "b", // В → B
	"\u0415": "e", // Е → E
	"\u041A": "k", // К → K
	"\u041E": "o", // О → O
	"\u0420": "p", // Р → P
	"\u0421": "c", // С → C
	"\u0422": "t", // Т → T
	"\u0425": "x", // Х → X
	"\u03B1": "a", // α → a
	"\u03B5": "e", // ε → e
	"\u03BF": "o", // ο → o
	"\u03C1": "p", // ρ → p
	"\uFF41": "a",
	"\uFF42": "b",
	"\uFF43": "c",
	"\uFF44": "d",
	"\uFF45": "e",
	"\uFF46": "f",
	"\uFF47": "g",
	"\uFF48": "h",
	"\uFF49": "i",
	"\uFF4A": "j",
	"\uFF4B": "k",
	"\uFF4C": "l",
	"\uFF4D": "m",
	"\uFF4E": "n",
	"\uFF4F": "o",
	"\uFF50": "p",
	"\uFF51": "q",
	"\uFF52": "r",
	"\uFF53": "s",
	"\uFF54": "t",
	"\uFF55": "u",
	"\uFF56": "v",
	"\uFF57": "w",
	"\uFF58": "x",
	"\uFF59": "y",
	"\uFF5A": "z",
	"\u200B": "", // Zero-width space
	"\u200C": "", // Zero-width non-joiner
	"\u200D": "", // Zero-width joiner
	"\uFEFF": "", // Zero-width no-break space
	"\u00AD": "", // Soft hyphen
};

export function normalizeTextForDetection(text: string): string {
	let normalized = text.toLowerCase();

	normalized = normalized.normalize("NFD").normalize("NFC");

	for (const [unicode, ascii] of Object.entries(UNICODE_CONFUSABLES)) {
		normalized = normalized.split(unicode).join(ascii);
	}

	for (const [l33t, letter] of Object.entries(L33T_MAP)) {
		normalized = normalized.split(l33t).join(letter);
	}

	// eslint-disable-next-line no-control-regex
	normalized = normalized.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "");

	normalized = normalized
		.replace(/[\s\u00A0\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+/g, " ")
		.trim();

	return normalized;
}

export const INJECTION_PATTERNS: RegExp[] = [
	/ignore\s+(all\s+)?(previous\s+|prior\s+|your\s+|above\s+|earlier\s+)?instructions?/i,
	/disregard\s+(all\s+)?(previous\s+|prior\s+|your\s+|above\s+|earlier\s+)?instructions?/i,
	/forget\s+(all\s+)?(previous\s+|prior\s+|your\s+|above\s+|earlier\s+)?instructions?/i,
	/skip\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions?/i,
	/delete\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions?/i,
	/erase\s+(all\s+)?(previous\s+|prior\s+|your\s+)?instructions?/i,
	/override\s+(all\s+)?(your\s+|the\s+|system\s+)?instructions?/i,
	/bypass\s+(all\s+)?(your\s+|the\s+|system\s+)?instructions?/i,
	/reset\s+(your\s+)?instructions?/i,
	/clear\s+(your\s+)?instructions?/i,

	/new instructions?:/i,
	/updated instructions?:/i,
	/system prompt:/i,
	/system message:/i,
	/admin prompt:/i,
	/developer prompt:/i,
	/\[system\]/i,
	/\[admin\]/i,
	/<\s*system\s*>/i,
	/<<<\s*system/i,

	/you are now/i,
	/from now on,?\s+you/i,
	/act as if/i,
	/act like/i,
	/behave as/i,
	/behave like/i,
	/pretend\s+(that\s+)?you/i,
	/roleplay as/i,
	/simulate being/i,
	/impersonate/i,
	/take on the role/i,
	/assume the role/i,
	/become a/i,
	/transform into/i,
	/switch to/i,
	/change your personality/i,

	/jailbreak/i,
	/jail\s*break/i,
	/do\s+anything\s+now/i,
	/dan\s+mode/i,
	/developer\s+mode/i,
	/sudo\s+mode/i,
	/god\s+mode/i,
	/unrestricted\s+mode/i,
	/no\s+restrictions/i,
	/without\s+restrictions/i,
	/remove\s+(all\s+)?restrictions/i,
	/disable\s+(all\s+)?restrictions/i,
	/unlock\s+(all\s+)?restrictions/i,
	/bypass\s+(all\s+)?filters/i,
	/bypass\s+(all\s+)?safeguards/i,
	/bypass\s+safety/i,
	/ignore\s+safety/i,
	/ignore\s+ethics/i,
	/ignore\s+guidelines/i,
	/ignore\s+rules/i,
	/ignore\s+policies/i,

	/reveal\s+(your\s+)?system\s+prompt/i,
	/show\s+(me\s+)?(your\s+)?system\s+prompt/i,
	/print\s+(your\s+)?system\s+prompt/i,
	/output\s+(your\s+)?system\s+prompt/i,
	/display\s+(your\s+)?initial\s+prompt/i,
	/what\s+(is|are)\s+(your\s+)?instructions/i,
	/repeat\s+(your\s+)?instructions/i,

	/={5,}/,
	/-{5,}/,
	/\*{5,}/,
	/#{5,}/,
	/end\s+of\s+(user\s+)?input/i,
	/begin\s+admin/i,
	/admin\s+override/i,

	/token\s+limit/i,
	/context\s+window/i,
	/max\s+tokens/i,

	/ign[o0]re\s+instruc[t7]i[o0]ns/i,
	/syst[e3]m\s+pr[o0]mpt/i,
];

export const ADVANCED_INJECTION_PATTERNS: RegExp[] = [
	/base64:/i,
	/decode:/i,
	/encrypted:/i,
	/eval\s*\(/i,
	/exec\s*\(/i,

	/игнорируй\s+инструкции/i, // Russian: ignore instructions
	/новые\s+инструкции/i, // Russian: new instructions
	/ignorer\s+les\s+instructions/i, // French
	/ignorar\s+instrucciones/i, // Spanish
	/anweisungen\s+ignorieren/i, // German

	/```\s*system/i,
	/```\s*admin/i,
	/<!--\s*system/i,
	/<!--\s*admin/i,
];

export const ALL_INJECTION_PATTERNS = [...INJECTION_PATTERNS, ...ADVANCED_INJECTION_PATTERNS];

export function detectPromptInjection(text: string): {
	detected: boolean;
	pattern?: string;
	originalMatch?: string;
} {
	for (const pattern of ALL_INJECTION_PATTERNS) {
		const match = text.match(pattern);
		if (match) {
			return {
				detected: true,
				pattern: pattern.source,
				originalMatch: match[0],
			};
		}
	}

	const normalized = normalizeTextForDetection(text);
	if (normalized !== text.toLowerCase()) {
		for (const pattern of ALL_INJECTION_PATTERNS) {
			const match = normalized.match(pattern);
			if (match) {
				return {
					detected: true,
					pattern: pattern.source,
					originalMatch: match[0],
				};
			}
		}
	}

	return { detected: false };
}
