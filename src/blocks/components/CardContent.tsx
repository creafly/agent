import { Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { CardContentBlock, Block } from "@/blocks/types";

export function CardContentBlockComponent({ children, style }: CardContentBlock) {
	return (
		<Section
			style={{
				padding: style?.padding
					? typeof style.padding === "number"
						? `${style.padding}px`
						: style.padding
					: "16px",
				backgroundColor: style?.backgroundColor,
			}}
		>
			{children.map((block: Block, index: number) => {
				const Component = BlockRenderer[block.type] as React.ComponentType<typeof block>;
				return <Component key={index} {...block} />;
			})}
		</Section>
	);
}
