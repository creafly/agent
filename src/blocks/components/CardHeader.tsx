import { Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { CardHeaderBlock, Block } from "@/blocks/types";

export function CardHeaderBlockComponent({ children, style }: CardHeaderBlock) {
	return (
		<Section
			style={{
				padding: style?.padding
					? typeof style.padding === "number"
						? `${style.padding}px`
						: style.padding
					: "16px 16px 0 16px",
				backgroundColor: style?.backgroundColor,
				borderBottom: style?.borderWidth
					? `${style.borderWidth}px ${style.borderStyle ?? "solid"} ${
							style.borderColor ?? "#e5e7eb"
					  }`
					: undefined,
			}}
		>
			{children.map((block: Block, index: number) => {
				const Component = BlockRenderer[block.type] as React.ComponentType<typeof block>;
				return <Component key={index} {...block} />;
			})}
		</Section>
	);
}
