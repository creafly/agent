import { Section, Text, Font } from "@react-email/components";
import { QuoteBlock, getFontFamily } from "@/blocks/types";

export function QuoteBlockComponent({ text, author, authorTitle, style }: QuoteBlock) {
	const borderLeftColor = style?.borderLeftColor ?? "#e5e7eb";
	const borderLeftWidth = style?.borderLeftWidth ?? 4;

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
			<Section
				style={{
					borderLeft: `${borderLeftWidth}px solid ${borderLeftColor}`,
					paddingLeft: style?.paddingLeft ?? 16,
					paddingRight: style?.paddingRight ?? 0,
					paddingTop: style?.paddingTop ?? 8,
					paddingBottom: style?.paddingBottom ?? 8,
					margin: style?.margin
						? typeof style.margin === "number"
							? `${style.margin}px`
							: style.margin
						: "16px 0",
					backgroundColor: style?.backgroundColor,
					borderRadius: style?.borderRadius ? `${style.borderRadius}px` : undefined,
				}}
			>
				<Text
					style={{
						fontSize: style?.fontSize ?? 16,
						fontStyle: "italic",
						fontFamily: getFontFamily(style?.fontFamily),
						color: style?.color ?? "#374151",
						lineHeight: style?.lineHeight ?? 1.6,
						margin: 0,
						marginBottom: author ? "12px" : "0",
					}}
				>
					"{text}"
				</Text>
				{author && (
					<Text
						style={{
							fontSize: style?.authorStyle?.fontSize ?? 14,
							fontFamily: getFontFamily(style?.authorStyle?.fontFamily ?? style?.fontFamily),
							color: style?.authorStyle?.color ?? "#6b7280",
							fontWeight: style?.authorStyle?.fontWeight ?? 500,
							margin: 0,
						}}
					>
						— {author}
						{authorTitle && <span style={{ fontWeight: 400 }}>, {authorTitle}</span>}
					</Text>
				)}
			</Section>
		</>
	);
}
