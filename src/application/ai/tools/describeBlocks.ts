import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import { GOOGLE_FONTS, SOCIAL_PLATFORMS } from "@/blocks/constants";

const TEXT_STYLE_DESC = {
	fontFamily: `Google Font name. Options: ${GOOGLE_FONTS.join(", ")}`,
	fontSize: "Font size in pixels (e.g., 14, 16, 18, 24)",
	fontWeight: "100-900 or 'normal' or 'bold'",
	color: "Text color (hex, rgb, or named color)",
	lineHeight: "Line height multiplier (e.g., 1.5, 1.6)",
	letterSpacing: "Letter spacing in pixels",
	textTransform: "'none' | 'uppercase' | 'lowercase' | 'capitalize'",
	textDecoration: "'none' | 'underline' | 'line-through'",
	textAlign: "'left' | 'center' | 'right' | 'justify'",
};

const BOX_STYLE_DESC = {
	backgroundColor: "Background color (hex, rgb, or named color)",
	padding: "Padding in pixels or CSS string (e.g., 16 or '16px 24px')",
	paddingTop: "Top padding in pixels",
	paddingBottom: "Bottom padding in pixels",
	paddingLeft: "Left padding in pixels",
	paddingRight: "Right padding in pixels",
	margin: "Margin in pixels or CSS string",
	marginTop: "Top margin in pixels",
	marginBottom: "Bottom margin in pixels",
	borderRadius: "Border radius in pixels",
	borderWidth: "Border width in pixels",
	borderColor: "Border color",
	borderStyle: "'solid' | 'dashed' | 'dotted' | 'none'",
};

export const describeBlocksTool = new DynamicStructuredTool({
	name: "describe_blocks",
	description:
		"Describes all available content blocks, their fields, and styling options for email templates",
	schema: z.object({}),
	func: async () => {
		return {
			availableFonts: GOOGLE_FONTS,
			styleGuide: {
				textStyle: TEXT_STYLE_DESC,
				boxStyle: BOX_STYLE_DESC,
			},
			blocks: {
				text: {
					description: "A text paragraph block",
					fields: {
						value: "string (required) - The text content",
					},
					style: { ...TEXT_STYLE_DESC, ...BOX_STYLE_DESC },
				},
				heading: {
					description: "A heading block (h1-h6)",
					fields: {
						level: "'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' (required)",
						text: "string (required) - The heading text",
					},
					style: { ...TEXT_STYLE_DESC, ...BOX_STYLE_DESC },
				},
				image: {
					description: "An image block",
					fields: {
						url: "string (required) - Image URL",
						alt: "string (required) - Alt text for accessibility",
						linkUrl: "string (optional) - URL to link the image to",
					},
					style: {
						width: "number or string (e.g., 600 or '100%')",
						height: "number or string",
						maxWidth: "number or string",
						objectFit: "'cover' | 'contain' | 'fill' | 'none'",
						alignment: "'left' | 'center' | 'right'",
						...BOX_STYLE_DESC,
					},
				},
				button: {
					description: "A call-to-action button",
					fields: {
						text: "string (required) - Button label",
						url: "string (required) - Button link URL",
					},
					style: {
						fontFamily: TEXT_STYLE_DESC.fontFamily,
						fontSize: TEXT_STYLE_DESC.fontSize,
						fontWeight: TEXT_STYLE_DESC.fontWeight,
						color: "Button text color",
						textTransform: TEXT_STYLE_DESC.textTransform,
						backgroundColor: "Button background color",
						hoverBackgroundColor: "Hover state background color",
						padding: "CSS padding string (e.g., '12px 24px')",
						paddingX: "Horizontal padding in pixels",
						paddingY: "Vertical padding in pixels",
						borderRadius: "Border radius in pixels",
						borderWidth: "Border width in pixels",
						borderColor: "Border color",
						fullWidth: "boolean - Make button full width",
					},
				},
				spacer: {
					description: "Vertical spacing block",
					fields: {
						height: "number (optional, default: 16) - Height in pixels",
					},
					style: null,
				},
				divider: {
					description: "Horizontal divider line",
					fields: {},
					style: {
						color: "Divider color (default: #e5e7eb)",
						thickness: "Line thickness in pixels (default: 1)",
						width: "Width as CSS string (e.g., '100%', '80%')",
						margin: "Vertical margin in pixels",
					},
				},
				list: {
					description: "Bulleted or numbered list",
					fields: {
						items: "string[] (required) - Array of list items",
						ordered: "boolean (optional, default: false) - Use numbers instead of bullets",
					},
					style: {
						...TEXT_STYLE_DESC,
						...BOX_STYLE_DESC,
						bulletColor: "Color of bullets/numbers",
						bulletSize: "Size of bullets in pixels",
						itemSpacing: "Spacing between items in pixels",
					},
				},
				social: {
					description:
						"DEPRECATED: Use flex_wrapper + link + icon instead. Social media links with icons.",
					deprecated: true,
					migrationGuide:
						"Replace with: { type: 'flex_wrapper', direction: 'row', style: { gap: 12 }, blocks: [{ type: 'link', url: '...', children: [{ type: 'icon', name: 'twitter' }] }] }",
					fields: {
						links: "Array of { platform, url, icon? }",
					},
					platforms: [...SOCIAL_PLATFORMS],
					style: {
						align: "'left' | 'center' | 'right'",
						iconSize: "Icon size in pixels (default: 24)",
						iconColor: "Icon color",
						gap: "Gap between icons in pixels",
						backgroundColor: "Background color",
						borderRadius: "Border radius in pixels",
					},
				},
				header: {
					description: "Email header with logo and navigation",
					fields: {
						logoUrl: "string (optional) - Logo image URL",
						logoAlt: "string (optional, default: 'Logo') - Logo alt text",
						logoWidth: "number (optional, default: 120) - Logo width",
						title: "string (optional) - Header title text",
						navLinks: "Array of { text, url } (optional)",
					},
					style: {
						...BOX_STYLE_DESC,
						align: "'left' | 'center' | 'right'",
						titleStyle: TEXT_STYLE_DESC,
						navLinkStyle: {
							color: "Link color",
							hoverColor: "Hover color",
							textDecoration: "'none' | 'underline'",
							fontWeight: "Font weight",
						},
					},
				},
				footer: {
					description: "Email footer with company info and links",
					fields: {
						companyName: "string (required) - Company name",
						address: "string (optional) - Company address",
						unsubscribeUrl: "string (optional) - Unsubscribe link URL",
						unsubscribeText: "string (optional, default: 'Unsubscribe')",
						links: "Array of { text, url } (optional)",
					},
					style: {
						...BOX_STYLE_DESC,
						textColor: "Footer text color",
						linkColor: "Footer link color",
						fontSize: "Font size in pixels",
						fontFamily: TEXT_STYLE_DESC.fontFamily,
					},
				},
				card: {
					description:
						"DEPRECATED: Use card_container + card_header + card_content + card_footer instead. Card component with image, title, description, and CTA.",
					deprecated: true,
					migrationGuide:
						"Replace with composable cards: { type: 'card_container', children: [{ type: 'card_header', children: [...] }, { type: 'card_content', children: [...] }, { type: 'card_footer', children: [...] }] }",
					fields: {
						imageUrl: "string (optional) - Card image URL",
						imageAlt: "string (optional) - Image alt text",
						title: "string (required) - Card title",
						description: "string (optional) - Card description",
						ctaText: "string (optional) - CTA button text",
						ctaUrl: "string (optional) - CTA button URL",
						layout: "'vertical' | 'horizontal' (optional, default: 'vertical')",
					},
					style: {
						...BOX_STYLE_DESC,
						imageStyle: {
							width: "Image width",
							height: "Image height",
							maxWidth: "Max width",
							borderRadius: "Border radius",
							objectFit: "'cover' | 'contain' | 'fill' | 'none'",
						},
						titleStyle: TEXT_STYLE_DESC,
						descriptionStyle: TEXT_STYLE_DESC,
						ctaStyle: {
							backgroundColor: "Button background",
							color: "Button text color",
							borderRadius: "Button border radius",
							padding: "Button padding",
						},
					},
				},
				section: {
					description: "Container for grouping blocks with shared styling",
					fields: {
						blocks: "Block[] (required) - Array of nested blocks",
					},
					style: BOX_STYLE_DESC,
				},
				grid_wrapper: {
					description: "Grid layout for arranging blocks in columns",
					fields: {
						columns: "number (required, 1-12) - Number of columns",
						blocks: "Block[] (required) - Array of blocks to arrange",
					},
					style: {
						...BOX_STYLE_DESC,
						gap: "Gap between all cells in pixels",
						columnGap: "Horizontal gap in pixels",
						rowGap: "Vertical gap in pixels",
					},
				},
				flex_wrapper: {
					description: "Flexbox layout for flexible block arrangements",
					fields: {
						direction: "'row' | 'column' (required) - Flex direction",
						blocks: "Block[] (required) - Array of blocks to arrange",
					},
					style: {
						...BOX_STYLE_DESC,
						gap: "Gap between items in pixels",
						align: "'start' | 'center' | 'end' | 'stretch'",
						justify: "'start' | 'center' | 'end' | 'between' | 'around'",
						wrap: "boolean - Allow items to wrap",
					},
				},
				conditional: {
					description: "Conditional rendering based on a condition",
					fields: {
						condition: "string (required) - Condition expression (e.g., 'user.isPremium')",
						showIf: "Block[] (required) - Blocks to show if condition is true",
						showElse: "Block[] (optional) - Blocks to show if condition is false",
					},
					style: null,
				},
				link: {
					description:
						"A hyperlink primitive - can contain text or nested blocks (icons, badges, etc.)",
					fields: {
						url: "string (required) - Link URL",
						text: "string (optional) - Link text (use if no children)",
						children: "Block[] (optional) - Nested blocks instead of text (e.g., icon, badge)",
					},
					style: {
						...TEXT_STYLE_DESC,
						...BOX_STYLE_DESC,
						display: "'inline' | 'inline-block' | 'block' (default: inline)",
					},
					examples: [
						"Simple text link: { type: 'link', url: 'https://...', text: 'Click here' }",
						"Icon link: { type: 'link', url: 'https://twitter.com/...', children: [{ type: 'icon', name: 'twitter' }] }",
					],
				},
				icon: {
					description: "An icon block - use built-in icons or custom URL",
					fields: {
						name: "string (optional) - Built-in icon name (see builtInIcons)",
						url: "string (optional) - Custom icon URL (use if name is not provided)",
						alt: "string (optional) - Alt text for accessibility",
					},
					builtInIcons: {
						social: [
							"twitter",
							"x",
							"facebook",
							"instagram",
							"linkedin",
							"youtube",
							"telegram",
							"github",
							"tiktok",
							"discord",
							"whatsapp",
							"pinterest",
							"reddit",
							"snapchat",
							"twitch",
							"spotify",
						],
						ui: [
							"mail",
							"phone",
							"globe",
							"mapPin",
							"calendar",
							"clock",
							"check",
							"checkCircle",
							"alertCircle",
							"alertTriangle",
							"info",
							"star",
							"heart",
							"thumbsUp",
							"arrowRight",
							"arrowLeft",
							"externalLink",
							"download",
							"share",
							"copy",
							"gift",
							"shoppingCart",
							"package",
							"truck",
							"creditCard",
							"lock",
							"unlock",
							"user",
							"users",
							"settings",
							"bell",
							"bookmark",
							"file",
							"folder",
							"image",
							"video",
							"play",
							"pause",
							"zap",
							"flame",
							"sparkles",
							"trophy",
							"target",
							"rocket",
						],
					},
					style: {
						size: "Icon size in pixels (default: 24)",
						color: "Icon color (hex, rgb, or named)",
						opacity: "Opacity 0-1",
						margin: "Margin in pixels or CSS string",
					},
				},
				card_container: {
					description:
						"Card container - use with card_header, card_content, card_footer for flexible cards",
					fields: {
						children:
							"Block[] (required) - Typically card_header, card_content, card_footer blocks",
					},
					style: {
						...BOX_STYLE_DESC,
						shadow: "'none' | 'sm' | 'md' | 'lg' (default: 'md')",
					},
				},
				card_header: {
					description: "Card header section - for title, subtitle, badges",
					fields: {
						children: "Block[] (required) - Typically heading, text, badge blocks",
					},
					style: BOX_STYLE_DESC,
				},
				card_content: {
					description: "Card main content section",
					fields: {
						children: "Block[] (required) - Any blocks",
					},
					style: BOX_STYLE_DESC,
				},
				card_footer: {
					description: "Card footer section - for actions, links, metadata",
					fields: {
						children: "Block[] (required) - Typically button, link, badge blocks",
					},
					style: {
						...BOX_STYLE_DESC,
						align: "'left' | 'center' | 'right' | 'between' (default: 'left')",
					},
				},
				quote: {
					description: "Blockquote with optional author attribution",
					fields: {
						text: "string (required) - Quote text",
						author: "string (optional) - Author name",
						authorTitle: "string (optional) - Author title/role",
					},
					style: {
						...TEXT_STYLE_DESC,
						...BOX_STYLE_DESC,
						borderLeftColor: "Left border color (default: #e5e7eb)",
						borderLeftWidth: "Left border width in pixels (default: 4)",
						authorStyle: TEXT_STYLE_DESC,
					},
				},
				callout: {
					description: "Highlighted callout box for important information",
					fields: {
						variant: "'info' | 'warning' | 'success' | 'error' (required)",
						title: "string (optional) - Callout title",
						children: "Block[] (required) - Content blocks",
						icon: "string (optional) - Custom icon URL (uses default based on variant if not provided)",
					},
					style: {
						...BOX_STYLE_DESC,
						titleStyle: TEXT_STYLE_DESC,
					},
					variantDefaults: {
						info: { bg: "#eff6ff", border: "#3b82f6", icon: "info" },
						warning: { bg: "#fffbeb", border: "#f59e0b", icon: "alertTriangle" },
						success: { bg: "#f0fdf4", border: "#22c55e", icon: "checkCircle" },
						error: { bg: "#fef2f2", border: "#ef4444", icon: "alertCircle" },
					},
				},
				badge: {
					description: "Small label/badge for tags, status, categories",
					fields: {
						text: "string (required) - Badge text",
						variant:
							"'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' (default: 'default')",
					},
					style: {
						...TEXT_STYLE_DESC,
						backgroundColor: "Background color (overrides variant)",
						padding: "Padding as CSS string",
						borderRadius: "Border radius in pixels",
					},
					variantDefaults: {
						default: { bg: "#f3f4f6", text: "#374151" },
						primary: { bg: "#3b82f6", text: "#ffffff" },
						secondary: { bg: "#6b7280", text: "#ffffff" },
						success: { bg: "#22c55e", text: "#ffffff" },
						warning: { bg: "#f59e0b", text: "#ffffff" },
						error: { bg: "#ef4444", text: "#ffffff" },
					},
				},
			},
			tips: [
				"Use sections to group related content with consistent styling",
				"Apply consistent fontFamily across blocks for professional look",
				"Use 16px as base fontSize, scale up for headings (24-32px for h1, 20-24px for h2)",
				"Maintain consistent padding (16-24px) and margins throughout",
				"Use brand colors consistently for buttons and accents",
				"Keep line-height between 1.5-1.7 for readability",
				"Use grid_wrapper for multi-column layouts (2-3 columns work best)",
				"Always include alt text for images for accessibility",
				"PREFER composable card blocks (card_container/header/content/footer) over legacy 'card' block",
				"PREFER link + icon over legacy 'social' block for social links",
				"Use flex_wrapper with direction='row' and gap for horizontal icon layouts",
				"Use callout for important notices - variant auto-styles colors",
				"Use badge for status indicators, tags, and categories",
				"Use quote for testimonials and citations with author attribution",
			],
			composablePatterns: {
				socialLinks: {
					description: "Social links using primitives instead of deprecated social block",
					example: {
						type: "flex_wrapper",
						direction: "row",
						style: { gap: 12, justify: "center" },
						blocks: [
							{
								type: "link",
								url: "https://twitter.com/...",
								children: [{ type: "icon", name: "twitter" }],
							},
							{
								type: "link",
								url: "https://github.com/...",
								children: [{ type: "icon", name: "github" }],
							},
						],
					},
				},
				flexibleCard: {
					description: "Composable card using card primitives",
					example: {
						type: "card_container",
						children: [
							{
								type: "card_header",
								children: [
									{ type: "heading", level: "h3", text: "Card Title" },
									{ type: "badge", text: "NEW", variant: "success" },
								],
							},
							{ type: "card_content", children: [{ type: "text", value: "Card description..." }] },
							{
								type: "card_footer",
								style: { align: "between" },
								children: [
									{ type: "text", value: "Footer info" },
									{ type: "button", text: "Learn More", url: "..." },
								],
							},
						],
					},
				},
			},
		};
	},
});
