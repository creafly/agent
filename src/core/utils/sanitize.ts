export function escapeHtml(str: string): string {
	if (typeof str !== "string") {
		return "";
	}

	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#x27;")
		.replace(/`/g, "&#x60;");
}

export function sanitizeForEmail(
	input: string,
	options: {
		maxLength?: number;
		allowNewlines?: boolean;
	} = {},
): string {
	const { maxLength = 1000, allowNewlines = false } = options;

	if (typeof input !== "string") {
		return "";
	}

	let sanitized = input;

	sanitized = sanitized.replace(/\0/g, "");

	if (allowNewlines) {
		// eslint-disable-next-line no-control-regex
		sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
	} else {
		// eslint-disable-next-line no-control-regex
		sanitized = sanitized.replace(/[\x00-\x1F\x7F]/g, " ");
	}

	if (sanitized.length > maxLength) {
		sanitized = sanitized.slice(0, maxLength);
	}

	sanitized = escapeHtml(sanitized);

	return sanitized.trim();
}

export function sanitizeName(name: string, maxLength = 100): string {
	if (typeof name !== "string") {
		return "";
	}

	// eslint-disable-next-line no-control-regex
	let sanitized = name.replace(/[\x00-\x1F\x7F]/g, "");

	sanitized = sanitized.replace(/[^\p{L}\p{M}\s\-']/gu, "");

	sanitized = sanitized.replace(/\s+/g, " ");

	if (sanitized.length > maxLength) {
		sanitized = sanitized.slice(0, maxLength);
	}

	return escapeHtml(sanitized.trim());
}

export function sanitizeCode(code: string, maxLength = 20): string {
	if (typeof code !== "string") {
		return "";
	}

	let sanitized = code.replace(/[^a-zA-Z0-9]/g, "");

	if (sanitized.length > maxLength) {
		sanitized = sanitized.slice(0, maxLength);
	}

	return sanitized;
}

export function sanitizeUrl(url: string): string {
	if (typeof url !== "string") {
		return "";
	}

	try {
		const parsed = new URL(url);

		if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
			return "";
		}

		if (url.toLowerCase().includes("javascript:") || url.toLowerCase().includes("data:")) {
			return "";
		}

		return parsed.href;
	} catch {
		return "";
	}
}
