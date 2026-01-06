import type { GenerationJob } from "@/infra/generation-jobs";

export interface JobResponse {
	id: string;
	status: string;
	type: string;
	conversationId: string | null;
	progress: number;
	progressMessage: string | null;
	result: GenerationJob["result"];
	html: string | null;
	error: string | null;
	errorCode: string | null;
	createdAt: string;
	startedAt: string | null;
	completedAt: string | null;
}

export function mapJobToResponse(job: GenerationJob): JobResponse {
	return {
		id: job.id,
		status: job.status,
		type: job.type,
		conversationId: job.conversationId,
		progress: job.progress,
		progressMessage: job.progressMessage,
		result: job.result,
		html: job.html,
		error: job.error,
		errorCode: job.errorCode,
		createdAt: job.createdAt.toISOString(),
		startedAt: job.startedAt?.toISOString() || null,
		completedAt: job.completedAt?.toISOString() || null,
	};
}

export function mapJobsToResponse(jobs: GenerationJob[]): JobResponse[] {
	return jobs.map(mapJobToResponse);
}
