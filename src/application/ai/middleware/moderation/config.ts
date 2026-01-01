export interface ModerationConfig {
	enabled?: boolean;
	modelName?: string;
	confidenceThreshold?: number;
	supportServiceUrl?: string;
	supportInternalApiKey?: string;
	logFlagged?: boolean;
	categories?: ModerationCategory[];
	blockFlagged?: boolean;
	rejectionMessage?: string;
}

export type ModerationCategory =
	| "plagiarism_request"
	| "harmful_content"
	| "policy_violation"
	| "spam"
	| "harassment"
	| "illegal_activity"
	| "adult_content"
	| "violence"
	| "self_harm"
	| "hate_speech";

export type ModerationSeverity = "low" | "medium" | "high" | "critical";

export interface ModerationResult {
	isFlagged: boolean;
	confidence: number;
	severity: ModerationSeverity;
	categories: ModerationCategory[];
	reason: string;
}

export const DEFAULT_CATEGORIES: ModerationCategory[] = [
	"plagiarism_request",
	"harmful_content",
	"policy_violation",
	"harassment",
	"hate_speech",
];

export const DEFAULT_REJECTION_MESSAGE =
	"I'm sorry, but I cannot process this request as it may violate our usage policies. If you believe this is an error, please contact support.";
