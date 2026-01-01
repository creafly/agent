import { Text, Font } from "@react-email/components";
import { BadgeBlock, getFontFamily } from "@/blocks/types";

const variantStyles = {
	default: {
		backgroundColor: "#f3f4f6",
		color: "#374151",
	},
	primary: {
		backgroundColor: "#3b82f6",
		color: "#ffffff",
	},
	secondary: {
		backgroundColor: "#6b7280",
		color: "#ffffff",
	},
	success: {
		backgroundColor: "#22c55e",
		color: "#ffffff",
	},
	warning: {
		backgroundColor: "#f59e0b",
		color: "#ffffff",
	},
	error: {
		backgroundColor: "#ef4444",
		color: "#ffffff",
	},
};

export function BadgeBlockComponent({ text, variant = "default", style }: BadgeBlock) {
	const variantStyle = variantStyles[variant];

	return (
		<>
			{style?.fontFamily && (
				<Font
					fontFamily={style.fontFamily}
					fallbackFontFamily="Helvetica"
					webFont={{
						url: `https://fonts.gstatic.com/s/${style.fontFamily
							.toLowerCase()
							.replace(/ /g, "")}/v1/font.woff2`,
						format: "woff2",
					}}
				/>
			)}
			<Text
				style={{
					display: "inline-block",
					fontSize: style?.fontSize ?? 12,
					fontWeight: style?.fontWeight ?? 500,
					fontFamily: getFontFamily(style?.fontFamily),
					color: style?.color ?? variantStyle.color,
					backgroundColor: style?.backgroundColor ?? variantStyle.backgroundColor,
					padding: style?.padding ?? "4px 8px",
					borderRadius: style?.borderRadius ?? 4,
					margin: 0,
					lineHeight: 1,
					textTransform: style?.textTransform,
				}}
			>
				{text}
			</Text>
		</>
	);
}
