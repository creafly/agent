import { lookup } from "node:dns/promises";
import { logger } from "@/core/logger";

export interface UrlValidationResult {
	valid: boolean;
	error?: string;
	resolvedIp?: string;
}

export interface UrlValidatorOptions {
	allowLocalhost?: boolean;
	allowPrivateIps?: boolean;
	allowedProtocols?: string[];
	maxUrlLength?: number;
	dnsTimeout?: number;
}

const DEFAULT_OPTIONS: Required<UrlValidatorOptions> = {
	allowLocalhost: false,
	allowPrivateIps: false,
	allowedProtocols: ["http:", "https:"],
	maxUrlLength: 2048,
	dnsTimeout: 5000,
};

function isPrivateIPv4(ip: string): boolean {
	const parts = ip.split(".").map(Number);
	if (parts.length !== 4 || parts.some((p) => isNaN(p) || p < 0 || p > 255)) {
		return false;
	}

	const [a, b, c, _] = parts;

	if (a === 127) return true;

	if (a === 10) return true;

	if (a === 172 && b >= 16 && b <= 31) return true;

	if (a === 192 && b === 168) return true;

	if (a === 169 && b === 254) return true;

	if (a === 0) return true;

	if (a === 100 && b >= 64 && b <= 127) return true;

	if (a === 192 && b === 0 && c === 0) return true;

	if (a === 192 && b === 0 && c === 2) return true;

	if (a === 198 && b === 51 && c === 100) return true;

	if (a === 203 && b === 0 && c === 113) return true;

	if (a >= 224 && a <= 239) return true;

	if (a >= 240) return true;

	return false;
}

function isPrivateIPv6(ip: string): boolean {
	const normalizedIp = ip.toLowerCase();

	if (normalizedIp === "::1" || normalizedIp === "0:0:0:0:0:0:0:1") return true;

	if (normalizedIp === "::" || normalizedIp === "0:0:0:0:0:0:0:0") return true;

	if (
		normalizedIp.startsWith("fe8") ||
		normalizedIp.startsWith("fe9") ||
		normalizedIp.startsWith("fea") ||
		normalizedIp.startsWith("feb")
	)
		return true;

	if (normalizedIp.startsWith("fc") || normalizedIp.startsWith("fd")) return true;

	if (normalizedIp.startsWith("ff")) return true;

	if (normalizedIp.startsWith("::ffff:")) {
		const ipv4Part = normalizedIp.slice(7);
		if (ipv4Part.includes(".")) {
			return isPrivateIPv4(ipv4Part);
		}
	}

	return false;
}

export function isPrivateIp(ip: string): boolean {
	if (ip.includes(":")) {
		return isPrivateIPv6(ip);
	}
	return isPrivateIPv4(ip);
}

export async function validateUrl(
	url: string,
	options: UrlValidatorOptions = {},
): Promise<UrlValidationResult> {
	const opts = { ...DEFAULT_OPTIONS, ...options };

	if (url.length > opts.maxUrlLength) {
		return {
			valid: false,
			error: `URL exceeds maximum length of ${opts.maxUrlLength} characters`,
		};
	}

	let parsedUrl: URL;
	try {
		parsedUrl = new URL(url);
	} catch {
		return {
			valid: false,
			error: "Invalid URL format",
		};
	}

	if (!opts.allowedProtocols.includes(parsedUrl.protocol)) {
		return {
			valid: false,
			error: `Protocol '${parsedUrl.protocol}' not allowed. Allowed: ${opts.allowedProtocols.join(", ")}`,
		};
	}

	if (parsedUrl.username || parsedUrl.password) {
		return {
			valid: false,
			error: "URLs with embedded credentials are not allowed",
		};
	}

	const hostname = parsedUrl.hostname;

	const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
	const ipv6Regex = /^\[?([0-9a-fA-F:]+)\]?$/;

	let resolvedIp: string;

	if (ipv4Regex.test(hostname)) {
		resolvedIp = hostname;
	} else if (ipv6Regex.test(hostname)) {
		resolvedIp = hostname.replace(/^\[|\]$/g, "");
	} else {
		try {
			const dnsResult = await Promise.race([
				lookup(hostname),
				new Promise<never>((_, reject) =>
					setTimeout(() => reject(new Error("DNS lookup timeout")), opts.dnsTimeout),
				),
			]);
			resolvedIp = dnsResult.address;
		} catch (error) {
			const message = error instanceof Error ? error.message : "Unknown error";
			logger.warn({ hostname, error: message }, "DNS resolution failed for URL validation");
			return {
				valid: false,
				error: `Failed to resolve hostname: ${message}`,
			};
		}
	}

	if (!opts.allowLocalhost) {
		if (
			hostname === "localhost" ||
			hostname === "127.0.0.1" ||
			hostname === "::1" ||
			hostname === "[::1]" ||
			resolvedIp === "127.0.0.1" ||
			resolvedIp === "::1"
		) {
			return {
				valid: false,
				error: "Localhost URLs are not allowed",
			};
		}
	}

	if (!opts.allowPrivateIps && isPrivateIp(resolvedIp)) {
		logger.warn({ url, hostname, resolvedIp }, "SSRF attempt blocked: URL resolves to private IP");
		return {
			valid: false,
			error: "URLs resolving to private/internal IP addresses are not allowed",
		};
	}

	return {
		valid: true,
		resolvedIp,
	};
}

export function createSafeFetch(options: UrlValidatorOptions = {}): typeof fetch {
	return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
		const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

		const validation = await validateUrl(url, options);
		if (!validation.valid) {
			throw new Error(`SSRF Protection: ${validation.error}`);
		}

		const maxRedirects = 5;
		let currentUrl = url;
		let redirectCount = 0;

		while (redirectCount < maxRedirects) {
			const response = await fetch(currentUrl, {
				...init,
				redirect: "manual",
			});

			if (response.status >= 300 && response.status < 400) {
				const location = response.headers.get("location");
				if (!location) {
					throw new Error("Redirect response missing Location header");
				}

				const redirectUrl = new URL(location, currentUrl).href;

				const redirectValidation = await validateUrl(redirectUrl, options);
				if (!redirectValidation.valid) {
					throw new Error(`SSRF Protection on redirect: ${redirectValidation.error}`);
				}

				currentUrl = redirectUrl;
				redirectCount++;
				continue;
			}

			return response;
		}

		throw new Error(`Too many redirects (max: ${maxRedirects})`);
	};
}
