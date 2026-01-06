import { FastifyRequest, FastifyReply } from "fastify";
import { logger } from "@/core/logger";
import { parseLocale, getErrorMessage, type Locale } from "@/core/i18n";
import { sanitizeError } from "@/core/utils";
import {
	tenantService,
	type TenantBranding,
	type ExtendedBranding,
} from "@/application/services/tenantService";
import { brandingClient } from "@/infra/branding";
import { buildTaskWithBranding } from "@/api/helper";
import { checkTokensBeforeGeneration } from "@/infra/subscriptions/tokenGuard";

export interface BaseRequestBody {
	task: string;
	tenantId: string;
	userId?: string;
	locale?: string;
	useCache?: boolean;
	branding?: Partial<TenantBranding>;
}

export interface AgentHandlerContext<TBody extends BaseRequestBody> {
	body: TBody;
	locale: Locale;
	userId: string;
	tenantId: string;
	authToken: string | null;
	branding: ExtendedBranding | TenantBranding | undefined;
	taskWithBranding: string;
	reply: FastifyReply;
}

async function getBrandingForTenant(
	authToken: string | null,
	tenantId: string,
	bodyBranding?: Partial<TenantBranding>
): Promise<ExtendedBranding | TenantBranding | undefined> {
	if (bodyBranding && Object.keys(bodyBranding).length > 0) {
		return { tenantId, ...bodyBranding };
	}

	if (authToken) {
		try {
			const brandingContext = await brandingClient.getBrandingContext(authToken, tenantId);
			if (brandingContext) {
				return {
					tenantId,
					brandName: brandingContext.brandName,
					logoUrl: brandingContext.logoUrl,
					brandingContext,
				};
			}
		} catch (error) {
			logger.warn(
				{ error, tenantId },
				"Failed to fetch branding from service, continuing without it"
			);
		}
	}

	return undefined;
}

export type AgentHandler<TBody extends BaseRequestBody, TResult> = (
	context: AgentHandlerContext<TBody>
) => Promise<TResult>;

interface AgentHandlerOptions {
	operationName: string;
	logFields?: (body: BaseRequestBody) => Record<string, unknown>;
}

export async function withAgentHandler<TBody extends BaseRequestBody, TResult>(
	req: FastifyRequest,
	reply: FastifyReply,
	options: AgentHandlerOptions,
	handler: AgentHandler<TBody, TResult>
): Promise<TResult | { error: string } | undefined> {
	const body = req.body as TBody;
	const locale = parseLocale(body.locale);

	if (!body.task || typeof body.task !== "string") {
		reply.status(400);
		return { error: getErrorMessage(locale, "missingTask") };
	}

	if (!tenantService.validateTenantId(body.tenantId)) {
		reply.status(400);
		return { error: getErrorMessage(locale, "missingTenantId") };
	}

	const { canProceed, authToken, user } = await checkTokensBeforeGeneration(
		req,
		reply,
		locale,
		body.tenantId
	);
	if (!canProceed) return;

	const userId = user?.userId ?? body.userId ?? "anonymous";
	const tenantId = user?.tenantId ?? body.tenantId;

	const branding = await getBrandingForTenant(authToken, body.tenantId, body.branding);
	const taskWithBranding = buildTaskWithBranding(body.task, branding);

	const logContext: Record<string, unknown> = {
		task: body.task,
		tenantId,
		userId,
		locale,
		hasBranding: !!branding,
	};

	if (options.logFields) {
		Object.assign(logContext, options.logFields(body));
	}

	logger.info(logContext, `${options.operationName} request received`);

	try {
		return await handler({
			body,
			locale,
			userId,
			tenantId,
			authToken,
			branding,
			taskWithBranding,
			reply,
		});
	} catch (error) {
		logger.error(
			{ error, task: body.task, tenantId: body.tenantId },
			`Failed to ${options.operationName.toLowerCase()}`
		);
		reply.status(500);
		return {
			error: sanitizeError(error, {
				fallbackMessage: getErrorMessage(locale, "unknownError"),
				context: { task: body.task, tenantId: body.tenantId },
			}),
		};
	}
}
