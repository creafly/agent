export interface PropsValidationOptions {
	maxSize?: number;
	maxDepth?: number;
	maxKeys?: number;
	maxStringLength?: number;
	maxArrayLength?: number;
}

const DEFAULT_OPTIONS: Required<PropsValidationOptions> = {
	maxSize: 100 * 1024,
	maxDepth: 10,
	maxKeys: 500,
	maxStringLength: 50000,
	maxArrayLength: 100,
};

export interface PropsValidationResult {
	valid: boolean;
	error?: string;
}

function countKeys(obj: unknown, depth = 0, maxDepth: number): number {
	if (depth > maxDepth) {
		return Infinity;
	}

	if (obj === null || typeof obj !== "object") {
		return 0;
	}

	if (Array.isArray(obj)) {
		return obj.reduce((sum, item) => sum + countKeys(item, depth + 1, maxDepth), 0);
	}

	const keys = Object.keys(obj);
	return (
		keys.length +
		keys.reduce((sum, key) => {
			return sum + countKeys((obj as Record<string, unknown>)[key], depth + 1, maxDepth);
		}, 0)
	);
}

function getMaxDepth(obj: unknown, currentDepth = 0): number {
	if (obj === null || typeof obj !== "object") {
		return currentDepth;
	}

	if (Array.isArray(obj)) {
		if (obj.length === 0) return currentDepth;
		return Math.max(...obj.map((item) => getMaxDepth(item, currentDepth + 1)));
	}

	const values = Object.values(obj);
	if (values.length === 0) return currentDepth;
	return Math.max(...values.map((val) => getMaxDepth(val, currentDepth + 1)));
}

function validateStrings(obj: unknown, maxLength: number): string | null {
	if (typeof obj === "string") {
		if (obj.length > maxLength) {
			return `String value exceeds maximum length of ${maxLength} characters`;
		}
		return null;
	}

	if (obj === null || typeof obj !== "object") {
		return null;
	}

	if (Array.isArray(obj)) {
		for (const item of obj) {
			const error = validateStrings(item, maxLength);
			if (error) return error;
		}
		return null;
	}

	for (const value of Object.values(obj)) {
		const error = validateStrings(value, maxLength);
		if (error) return error;
	}

	return null;
}

function validateArrays(obj: unknown, maxLength: number): string | null {
	if (obj === null || typeof obj !== "object") {
		return null;
	}

	if (Array.isArray(obj)) {
		if (obj.length > maxLength) {
			return `Array exceeds maximum length of ${maxLength} items`;
		}
		for (const item of obj) {
			const error = validateArrays(item, maxLength);
			if (error) return error;
		}
		return null;
	}

	for (const value of Object.values(obj)) {
		const error = validateArrays(value, maxLength);
		if (error) return error;
	}

	return null;
}

export function validateTemplateProps(
	props: unknown,
	options: PropsValidationOptions = {},
): PropsValidationResult {
	const opts = { ...DEFAULT_OPTIONS, ...options };

	if (props === null || typeof props !== "object" || Array.isArray(props)) {
		return { valid: false, error: "Props must be a plain object" };
	}

	try {
		const serialized = JSON.stringify(props);
		if (serialized.length > opts.maxSize) {
			return {
				valid: false,
				error: `Props size (${serialized.length} bytes) exceeds maximum of ${opts.maxSize} bytes`,
			};
		}
	} catch {
		return { valid: false, error: "Props contains non-serializable values" };
	}

	const depth = getMaxDepth(props);
	if (depth > opts.maxDepth) {
		return {
			valid: false,
			error: `Props nesting depth (${depth}) exceeds maximum of ${opts.maxDepth}`,
		};
	}

	const keyCount = countKeys(props, 0, opts.maxDepth);
	if (keyCount > opts.maxKeys) {
		return {
			valid: false,
			error: `Props key count (${keyCount}) exceeds maximum of ${opts.maxKeys}`,
		};
	}

	const stringError = validateStrings(props, opts.maxStringLength);
	if (stringError) {
		return { valid: false, error: stringError };
	}

	const arrayError = validateArrays(props, opts.maxArrayLength);
	if (arrayError) {
		return { valid: false, error: arrayError };
	}

	return { valid: true };
}

export function validateTemplateBlocks(
	blocks: unknown,
	options: PropsValidationOptions = {},
): PropsValidationResult {
	if (blocks === null || blocks === undefined) {
		return { valid: true };
	}

	if (!Array.isArray(blocks)) {
		return { valid: false, error: "Blocks must be an array" };
	}

	const opts = { ...DEFAULT_OPTIONS, ...options, maxArrayLength: 50 };

	if (blocks.length > opts.maxArrayLength) {
		return {
			valid: false,
			error: `Blocks count (${blocks.length}) exceeds maximum of ${opts.maxArrayLength}`,
		};
	}

	for (let i = 0; i < blocks.length; i++) {
		const block = blocks[i];
		if (typeof block !== "object" || block === null) {
			return { valid: false, error: `Block at index ${i} is not a valid object` };
		}

		const blockValidation = validateTemplateProps(block, {
			...opts,
			maxSize: 50 * 1024,
			maxDepth: 5,
			maxKeys: 100,
		});

		if (!blockValidation.valid) {
			return { valid: false, error: `Block at index ${i}: ${blockValidation.error}` };
		}
	}

	return { valid: true };
}
