import { Section, Row, Column } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { CardFooterBlock, Block } from "@/blocks/types";

export function CardFooterBlockComponent({ children, style }: CardFooterBlock) {
	const align = style?.align ?? "left";

	const getJustify = () => {
		switch (align) {
			case "center":
				return "center";
			case "right":
				return "right";
			case "between":
				return "left";
			default:
				return "left";
		}
	};

	if (align === "between" && children.length > 1) {
		return (
			<Section
				style={{
					padding: style?.padding
						? typeof style.padding === "number"
							? `${style.padding}px`
							: style.padding
						: "0 16px 16px 16px",
					backgroundColor: style?.backgroundColor,
					borderTop: style?.borderWidth
						? `${style.borderWidth}px ${style.borderStyle ?? "solid"} ${
								style.borderColor ?? "#e5e7eb"
						  }`
						: undefined,
				}}
			>
				<Row>
					{children.map((block: Block, index: number) => {
						const Component = BlockRenderer[block.type] as React.ComponentType<typeof block>;
						return (
							<Column
								key={index}
								style={{
									textAlign: index === 0 ? "left" : "right",
									verticalAlign: "middle",
								}}
							>
								<Component {...block} />
							</Column>
						);
					})}
				</Row>
			</Section>
		);
	}

	return (
		<Section
			style={{
				padding: style?.padding
					? typeof style.padding === "number"
						? `${style.padding}px`
						: style.padding
					: "0 16px 16px 16px",
				backgroundColor: style?.backgroundColor,
				textAlign: getJustify(),
				borderTop: style?.borderWidth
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
