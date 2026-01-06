export type JobStatus =
	| "pending"
	| "processing"
	| "streaming"
	| "completed"
	| "failed"
	| "cancelled";

export type JobType = "generate" | "refine" | "preview";

export type SSEEventType =
	| "job:started"
	| "job:progress"
	| "job:chunk"
	| "job:completed"
	| "job:failed"
	| "job:cancelled"
	| "job:heartbeat"
	| "job:agent_event";

export type ContentType = "template" | "image" | "video";

export interface ImageSettings {
	aspectRatio?: string;
	style?: string;
	negativePrompt?: string;
}

export interface VideoSettings {
	aspectRatio?: string;
	style?: string;
	duration?: string;
}

export interface Attachment {
	type: "image" | "document";
	url: string;
	name: string;
	contentType: string;
}

export interface GenerateJobInput {
	task: string;
	language?: string;
	conversationId?: string;
	templateType?: string;
	contentType?: ContentType;
	tenantBranding?: string;
	imageSettings?: ImageSettings;
	videoSettings?: VideoSettings;
	attachments?: Attachment[];
}

export interface RefineJobInput {
	task: string;
	existingTemplate: string;
	existingProps: Record<string, unknown>;
	existingBlocks?: Record<string, unknown>[];
	conversationId?: string;
	language?: string;
	attachments?: Attachment[];
}

export interface PreviewJobInput {
	task: string;
	language?: string;
}

export type JobInput = GenerateJobInput | RefineJobInput | PreviewJobInput;

export interface ImageContent {
	type: "image";
	prompt: string;
	negativePrompt?: string;
	aspectRatio?: string;
	style: string;
	summary: string;
	imageUrl?: string;
	imageBase64?: string;
	revisedPrompt?: string;
}

export interface VideoContent {
	type: "video";
	prompt: string;
	style: string;
	summary: string;
	videoUrl?: string;
	thumbnailUrl?: string;
	durationSeconds?: number;
	aspectRatio?: string;
}

export interface GenerationResult {
	type: "email" | "conversation" | "image" | "video";
	content?: string;
	template?: string;
	subject?: string;
	props?: Record<string, unknown>;
	blocks?: Record<string, unknown>[];
	html?: string;
	summary?: string;
	imageContent?: ImageContent;
	videoContent?: VideoContent;
}

export interface TokenUsage {
	inputTokens: number;
	outputTokens: number;
	totalTokens: number;
	model?: string;
}

export interface GenerationJob {
	id: string;
	tenantId: string;
	userId: string;
	conversationId: string | null;

	type: JobType;
	status: JobStatus;

	input: JobInput;

	progress: number;
	progressMessage: string | null;

	partialResult: Partial<GenerationResult> | null;
	streamPosition: number;

	result: GenerationResult | null;
	html: string | null;

	tokenUsage: TokenUsage | null;

	error: string | null;
	errorCode: string | null;
	retryCount: number;
	maxRetries: number;
	nextRetryAt: Date | null;

	startedAt: Date | null;
	completedAt: Date | null;
	expiresAt: Date | null;
	createdAt: Date;
	updatedAt: Date;

	workerId: string | null;
	lockedAt: Date | null;
	lockExpiresAt: Date | null;
}

export interface JobStartedEvent {
	type: "job:started";
	jobId: string;
	conversationId: string | null;
	status: JobStatus;
	timestamp: string;
}

export interface JobProgressEvent {
	type: "job:progress";
	jobId: string;
	progress: number;
	message: string | null;
	timestamp: string;
}

export interface JobChunkEvent {
	type: "job:chunk";
	jobId: string;
	position: number;
	chunk: string;
	timestamp: string;
}

export interface JobCompletedEvent {
	type: "job:completed";
	jobId: string;
	result: GenerationResult;
	html: string | null;
	tokenUsage: TokenUsage | null;
	timestamp: string;
}

export interface JobFailedEvent {
	type: "job:failed";
	jobId: string;
	error: string;
	errorCode: string | null;
	canRetry: boolean;
	timestamp: string;
}

export interface JobCancelledEvent {
	type: "job:cancelled";
	jobId: string;
	timestamp: string;
}

export interface JobHeartbeatEvent {
	type: "job:heartbeat";
	jobId: string;
	status: JobStatus;
	progress: number;
	timestamp: string;
}

export interface JobAgentEvent {
	type: "job:agent_event";
	jobId: string;
	eventType: string;
	toolName: string | null;
	message: string | null;
	timestamp: string;
}

export type SSEEvent =
	| JobStartedEvent
	| JobProgressEvent
	| JobChunkEvent
	| JobCompletedEvent
	| JobFailedEvent
	| JobCancelledEvent
	| JobHeartbeatEvent
	| JobAgentEvent;

export interface GenerationWorkerConfig {
	pollIntervalMs: number;
	batchSize: number;
	maxRetries: number;
	lockTimeoutMs: number;
	heartbeatIntervalMs: number;
	jobExpirationHours: number;
	cleanupIntervalMs: number;
	workerId: string;
}

export const defaultWorkerConfig: GenerationWorkerConfig = {
	pollIntervalMs: 500,
	batchSize: 5,
	maxRetries: 3,
	lockTimeoutMs: 5 * 60 * 1000,
	heartbeatIntervalMs: 10 * 1000,
	jobExpirationHours: 24,
	cleanupIntervalMs: 60 * 60 * 1000,
	workerId: `worker-${process.pid}-${Date.now()}`,
};

export interface CreateJobRequest {
	tenantId: string;
	userId: string;
	type: JobType;
	input: JobInput;
	conversationId?: string;
}

export interface JobQueryOptions {
	tenantId?: string;
	userId?: string;
	status?: JobStatus | JobStatus[];
	type?: JobType;
	limit?: number;
	offset?: number;
}

export const ErrorCodes = {
	RATE_LIMITED: "RATE_LIMITED",
	INSUFFICIENT_TOKENS: "INSUFFICIENT_TOKENS",
	CONTENT_FILTERED: "CONTENT_FILTERED",
	MODEL_ERROR: "MODEL_ERROR",
	TIMEOUT: "TIMEOUT",
	CANCELLED: "CANCELLED",
	INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
