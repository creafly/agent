import { Section, Text, Row, Column, Img } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { CalloutBlock, Block, getFontFamily } from "@/blocks/types";

const variantStyles = {
	info: {
		backgroundColor: "#eff6ff",
		borderColor: "#3b82f6",
		iconColor: "#3b82f6",
		titleColor: "#1e40af",
		iconUrl: "https://unpkg.com/lucide-static@latest/icons/info.svg",
	},
	warning: {
		backgroundColor: "#fffbeb",
		borderColor: "#f59e0b",
		iconColor: "#f59e0b",
		titleColor: "#92400e",
		iconUrl: "https://unpkg.com/lucide-static@latest/icons/alert-triangle.svg",
	},
	success: {
		backgroundColor: "#f0fdf4",
		borderColor: "#22c55e",
		iconColor: "#22c55e",
		titleColor: "#166534",
		iconUrl: "https://unpkg.com/lucide-static@latest/icons/check-circle.svg",
	},
	error: {
		backgroundColor: "#fef2f2",
		borderColor: "#ef4444",
		iconColor: "#ef4444",
		titleColor: "#991b1b",
		iconUrl: "https://unpkg.com/lucide-static@latest/icons/alert-circle.svg",
	},
};

export function CalloutBlockComponent({ variant, title, children, icon, style }: CalloutBlock) {
	const variantStyle = variantStyles[variant];

	return (
		<Section
			style={{
				backgroundColor: style?.backgroundColor ?? variantStyle.backgroundColor,
				borderLeft: `4px solid ${style?.borderColor ?? variantStyle.borderColor}`,
				borderRadius: style?.borderRadius ? `${style.borderRadius}px` : "6px",
				padding: style?.padding
					? typeof style.padding === "number"
						? `${style.padding}px`
						: style.padding
					: "16px",
				margin: style?.margin
					? typeof style.margin === "number"
						? `${style.margin}px`
						: style.margin
					: "16px 0",
			}}
		>
			<Row>
				<Column style={{ width: "32px", verticalAlign: "top" }}>
					<Img
						src={icon ?? variantStyle.iconUrl}
						alt={variant}
						width={20}
						height={20}
						style={{ display: "block" }}
					/>
				</Column>
				<Column style={{ verticalAlign: "top" }}>
					{title && (
						<Text
							style={{
								fontSize: style?.titleStyle?.fontSize ?? 14,
								fontWeight: style?.titleStyle?.fontWeight ?? 600,
								fontFamily: getFontFamily(style?.titleStyle?.fontFamily),
								color: style?.titleStyle?.color ?? variantStyle.titleColor,
								margin: "0 0 8px 0",
							}}
						>
							{title}
						</Text>
					)}
					{children.map((block: Block, index: number) => {
						const Component = BlockRenderer[block.type] as React.ComponentType<typeof block>;
						return <Component key={index} {...block} />;
					})}
				</Column>
			</Row>
		</Section>
	);
}
