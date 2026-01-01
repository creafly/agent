import { BlockRenderer } from "@/blocks/index";
import { ConditionalBlock, Block } from "@/blocks/types";

export type ConditionalContext = Record<string, unknown>;

type Operator =
  | "=="
  | "==="
  | "!="
  | "!=="
  | ">"
  | "<"
  | ">="
  | "<="
  | "&&"
  | "||"
  | "!"
  | "in"
  | "contains"
  | "startsWith"
  | "endsWith"
  | "matches"
  | "empty"
  | "notEmpty"
  | "truthy"
  | "falsy";

interface ParsedCondition {
  left: string;
  operator: Operator;
  right?: string;
}

function getContextValue(path: string, context: ConditionalContext): unknown {
  const trimmed = path.trim();

  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed === "null") return null;
  if (trimmed === "undefined") return undefined;

  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }

  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== "") {
    return num;
  }

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const inner = trimmed.slice(1, -1);
    if (inner.trim() === "") return [];
    return inner
      .split(",")
      .map((item) => getContextValue(item.trim(), context));
  }

  const parts = trimmed.split(".");
  let value: unknown = context;

  for (const part of parts) {
    if (value === null || value === undefined) {
      return undefined;
    }
    if (
      typeof value === "object" &&
      part in (value as Record<string, unknown>)
    ) {
      value = (value as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return value;
}

function parseCondition(condition: string): ParsedCondition | null {
  const trimmed = condition.trim();

  if (trimmed.startsWith("!") && !trimmed.includes(" ")) {
    return {
      left: trimmed.slice(1).trim(),
      operator: "falsy",
    };
  }

  const propertyOperators: Operator[] = [
    "empty",
    "notEmpty",
    "truthy",
    "falsy",
  ];
  for (const op of propertyOperators) {
    if (trimmed.endsWith(`.${op}`)) {
      return {
        left: trimmed.slice(0, -(op.length + 1)).trim(),
        operator: op,
      };
    }
  }

  const binaryOperators: Operator[] = [
    "===",
    "!==",
    "==",
    "!=",
    ">=",
    "<=",
    ">",
    "<",
    "&&",
    "||",
    " in ",
    " contains ",
    " startsWith ",
    " endsWith ",
    " matches ",
  ] as Operator[];

  for (const op of binaryOperators) {
    const opStr = typeof op === "string" ? op : String(op);
    const index = trimmed.indexOf(opStr);
    if (index !== -1) {
      const cleanOp = opStr.trim() as Operator;
      return {
        left: trimmed.slice(0, index).trim(),
        operator: cleanOp,
        right: trimmed.slice(index + opStr.length).trim(),
      };
    }
  }

  return {
    left: trimmed,
    operator: "truthy",
  };
}

function isEmpty(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") return value.trim() === "";
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

function evaluateSingleCondition(
  parsed: ParsedCondition,
  context: ConditionalContext
): boolean {
  const leftValue = getContextValue(parsed.left, context);
  const rightValue =
    parsed.right !== undefined
      ? getContextValue(parsed.right, context)
      : undefined;

  switch (parsed.operator) {
    case "truthy":
      return Boolean(leftValue);

    case "falsy":
    case "!":
      return !leftValue;

    case "empty":
      return isEmpty(leftValue);

    case "notEmpty":
      return !isEmpty(leftValue);

    case "==":
      return leftValue == rightValue;

    case "===":
      return leftValue === rightValue;

    case "!=":
      return leftValue != rightValue;

    case "!==":
      return leftValue !== rightValue;

    case ">":
      return Number(leftValue) > Number(rightValue);

    case "<":
      return Number(leftValue) < Number(rightValue);

    case ">=":
      return Number(leftValue) >= Number(rightValue);

    case "<=":
      return Number(leftValue) <= Number(rightValue);

    case "in":
      if (Array.isArray(rightValue)) {
        return rightValue.includes(leftValue);
      }
      if (typeof rightValue === "string" && typeof leftValue === "string") {
        return rightValue.includes(leftValue);
      }
      return false;

    case "contains":
      if (Array.isArray(leftValue)) {
        return leftValue.includes(rightValue);
      }
      if (typeof leftValue === "string" && typeof rightValue === "string") {
        return leftValue.includes(rightValue);
      }
      return false;

    case "startsWith":
      if (typeof leftValue === "string" && typeof rightValue === "string") {
        return leftValue.startsWith(rightValue);
      }
      return false;

    case "endsWith":
      if (typeof leftValue === "string" && typeof rightValue === "string") {
        return leftValue.endsWith(rightValue);
      }
      return false;

    case "matches":
      if (typeof leftValue === "string" && typeof rightValue === "string") {
        try {
          const regex = new RegExp(rightValue);
          return regex.test(leftValue);
        } catch {
          return false;
        }
      }
      return false;

    case "&&":
      return Boolean(leftValue) && Boolean(rightValue);

    case "||":
      return Boolean(leftValue) || Boolean(rightValue);

    default:
      return false;
  }
}

export function evaluateCondition(
  condition: string,
  context: ConditionalContext
): boolean {
  try {
    const trimmed = condition.trim();

    if (trimmed.includes(" || ")) {
      const parts = trimmed.split(" || ");
      return parts.some((part) => evaluateCondition(part.trim(), context));
    }

    if (trimmed.includes(" && ")) {
      const parts = trimmed.split(" && ");
      return parts.every((part) => evaluateCondition(part.trim(), context));
    }

    const parsed = parseCondition(trimmed);
    if (!parsed) {
      return false;
    }

    return evaluateSingleCondition(parsed, context);
  } catch {
    return false;
  }
}

type Props = ConditionalBlock & {
  context?: ConditionalContext;
};

export function ConditionalBlockComponent({
  condition,
  showIf,
  showElse = [],
  context = {},
}: Props) {
  const shouldShow = evaluateCondition(condition, context);
  const blocksToRender = shouldShow ? showIf : showElse;

  if (blocksToRender.length === 0) {
    return null;
  }

  return (
    <>
      {blocksToRender.map((block: Block, index: number) => {
        const Component = BlockRenderer[block.type] as React.ComponentType<
          typeof block & { context?: ConditionalContext }
        >;
        if (!Component) {
          return null;
        }
        return (
          <Component
            key={`${block.type}-${index}`}
            {...block}
            context={context}
          />
        );
      })}
    </>
  );
}
