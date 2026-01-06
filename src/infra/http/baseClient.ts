import { logger } from "@/core/logger";

export interface HttpClientConfig {
	baseUrl: string;
	serviceName: string;
	defaultHeaders?: Record<string, string>;
}

export interface RequestOptions {
	headers?: Record<string, string>;
	tenantId?: string;
	timeout?: number;
}

export interface HttpResponse<T> {
	ok: boolean;
	status: number;
	data?: T;
	error?: string;
}

export abstract class BaseHttpClient {
	protected readonly baseUrl: string;
	protected readonly serviceName: string;
	protected readonly defaultHeaders: Record<string, string>;

	constructor(config: HttpClientConfig) {
		this.baseUrl = config.baseUrl;
		this.serviceName = config.serviceName;
		this.defaultHeaders = config.defaultHeaders ?? {};
	}

	protected buildUrl(path: string): string {
		return `${this.baseUrl}${path}`;
	}

	protected buildHeaders(
		accessToken?: string,
		options?: RequestOptions,
	): Record<string, string> {
		const headers: Record<string, string> = {
			"Content-Type": "application/json",
			...this.defaultHeaders,
		};

		if (accessToken) {
			headers["Authorization"] = accessToken.startsWith("Bearer ")
				? accessToken
				: `Bearer ${accessToken}`;
		}

		if (options?.tenantId) {
			headers["X-Tenant-ID"] = options.tenantId;
		}

		if (options?.headers) {
			Object.assign(headers, options.headers);
		}

		return headers;
	}

	protected async get<T>(
		path: string,
		accessToken?: string,
		options?: RequestOptions,
	): Promise<HttpResponse<T>> {
		const url = this.buildUrl(path);
		const headers = this.buildHeaders(accessToken, options);

		logger.debug({ url, serviceName: this.serviceName }, `GET request to ${this.serviceName}`);

		try {
			const response = await fetch(url, {
				method: "GET",
				headers,
			});

			return this.handleResponse<T>(response);
		} catch (error) {
			logger.error({ error, url }, `Failed to connect to ${this.serviceName}`);
			return { ok: false, status: 0, error: "Connection failed" };
		}
	}

	protected async post<T, B = unknown>(
		path: string,
		body: B,
		accessToken?: string,
		options?: RequestOptions,
	): Promise<HttpResponse<T>> {
		const url = this.buildUrl(path);
		const headers = this.buildHeaders(accessToken, options);

		logger.debug({ url, serviceName: this.serviceName }, `POST request to ${this.serviceName}`);

		try {
			const response = await fetch(url, {
				method: "POST",
				headers,
				body: JSON.stringify(body),
			});

			return this.handleResponse<T>(response);
		} catch (error) {
			logger.error({ error, url }, `Failed to connect to ${this.serviceName}`);
			return { ok: false, status: 0, error: "Connection failed" };
		}
	}

	private async handleResponse<T>(response: Response): Promise<HttpResponse<T>> {
		if (!response.ok) {
			const errorText = await response.text();
			logger.warn(
				{ status: response.status, error: errorText, serviceName: this.serviceName },
				`Request to ${this.serviceName} failed`,
			);
			return { ok: false, status: response.status, error: errorText };
		}

		try {
			const data = (await response.json()) as T;
			return { ok: true, status: response.status, data };
		} catch {
			return { ok: true, status: response.status };
		}
	}
}
