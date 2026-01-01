import { Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { CardContainerBlock, Block } from "@/blocks/types";

const shadows = {
	none: "none",
	sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
	md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1)",
	lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1)",
};

export function CardContainerBlockComponent({ children, style }: CardContainerBlock) {
	const shadow = style?.shadow ?? "sm";

	return (
		<Section
			style={{
				backgroundColor: style?.backgroundColor ?? "#ffffff",
				borderRadius: style?.borderRadius ? `${style.borderRadius}px` : "8px",
				borderWidth: style?.borderWidth ? `${style.borderWidth}px` : "1px",
				borderStyle: style?.borderStyle ?? "solid",
				borderColor: style?.borderColor ?? "#e5e7eb",
				boxShadow: shadows[shadow],
				overflow: "hidden",
				margin: style?.margin
					? typeof style.margin === "number"
						? `${style.margin}px`
						: style.margin
					: "0 0 16px 0",
				marginBottom: style?.marginBottom ? `${style.marginBottom}px` : undefined,
			}}
		>
			{children.map((block: Block, index: number) => {
				const Component = BlockRenderer[block.type] as React.ComponentType<typeof block>;
				return <Component key={index} {...block} />;
			})}
		</Section>
	);
}
