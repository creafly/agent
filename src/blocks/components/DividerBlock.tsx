import { Hr } from "@react-email/components";
import { DividerBlock } from "@/blocks/types";

export function DividerBlockComponent({ style }: DividerBlock) {
  const color = style?.color ?? "#e5e7eb";
  const thickness = style?.thickness ?? 1;
  const width = style?.width ?? "100%";
  const margin = style?.margin ?? 24;

  return (
    <Hr
      style={{
        borderColor: color,
        borderTopWidth: `${thickness}px`,
        borderTopStyle: "solid",
        width,
        margin: `${margin}px 0`,
      }}
    />
  );
}
