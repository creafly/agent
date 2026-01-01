import type { BlockType, Block } from "./types";

export const GOOGLE_FONTS = [
	"Inter",
	"Roboto",
	"Open Sans",
	"Lato",
	"Montserrat",
	"Poppins",
	"Raleway",
	"Nunito",
	"Playfair Display",
	"Merriweather",
	"Source Sans Pro",
	"Ubuntu",
	"Oswald",
	"Quicksand",
	"Work Sans",
	"DM Sans",
	"Manrope",
	"Plus Jakarta Sans",
	"Space Grotesk",
	"Outfit",
] as const;

export type GoogleFontName = (typeof GOOGLE_FONTS)[number];

export const BLOCK_DEFINITIONS: Record<
	BlockType,
	{ label: string; description: string; editableFields: string[] }
> = {
	text: {
		label: "Text",
		description: "A paragraph of text",
		editableFields: ["value"],
	},
	heading: {
		label: "Heading",
		description: "A heading (h1-h6)",
		editableFields: ["text", "level"],
	},
	image: {
		label: "Image",
		description: "An image with optional link",
		editableFields: ["url", "alt", "linkUrl"],
	},
	button: {
		label: "Button",
		description: "A call-to-action button",
		editableFields: ["text", "url"],
	},
	spacer: {
		label: "Spacer",
		description: "Vertical spacing",
		editableFields: ["height"],
	},
	divider: {
		label: "Divider",
		description: "A horizontal line",
		editableFields: [],
	},
	list: {
		label: "List",
		description: "An ordered or unordered list",
		editableFields: ["items", "ordered"],
	},
	footer: {
		label: "Footer",
		description: "Email footer with company info",
		editableFields: ["companyName", "address", "unsubscribeUrl", "unsubscribeText", "links"],
	},
	header: {
		label: "Header",
		description: "Email header with logo and nav",
		editableFields: ["logoUrl", "logoAlt", "title", "navLinks"],
	},
	section: {
		label: "Section",
		description: "A container for other blocks",
		editableFields: ["blocks"],
	},
	conditional: {
		label: "Conditional",
		description: "Conditional rendering based on a condition",
		editableFields: ["condition", "showIf", "showElse"],
	},
	grid_wrapper: {
		label: "Grid",
		description: "A grid layout container",
		editableFields: ["columns", "blocks"],
	},
	flex_wrapper: {
		label: "Flex",
		description: "A flex layout container",
		editableFields: ["direction", "blocks"],
	},
	link: {
		label: "Link",
		description: "A hyperlink with text or nested blocks",
		editableFields: ["url", "text", "children"],
	},
	icon: {
		label: "Icon",
		description: "An icon (built-in or custom URL)",
		editableFields: ["name", "url"],
	},
	card_container: {
		label: "Card Container",
		description: "Composable card wrapper (shadcn-style)",
		editableFields: ["children"],
	},
	card_header: {
		label: "Card Header",
		description: "Header section of a card",
		editableFields: ["children"],
	},
	card_content: {
		label: "Card Content",
		description: "Main content section of a card",
		editableFields: ["children"],
	},
	card_footer: {
		label: "Card Footer",
		description: "Footer section of a card",
		editableFields: ["children"],
	},
	quote: {
		label: "Quote",
		description: "A blockquote with optional author",
		editableFields: ["text", "author", "authorTitle"],
	},
	callout: {
		label: "Callout",
		description: "Highlighted info/warning/success/error box",
		editableFields: ["variant", "title", "children"],
	},
	badge: {
		label: "Badge",
		description: "A small label/tag",
		editableFields: ["text", "variant"],
	},
};

export const SOCIAL_PLATFORMS = [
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
] as const;

export type SocialPlatformName = (typeof SOCIAL_PLATFORMS)[number];

export const TEMPLATE_TYPES = [
	"media_digest",
	"welcome",
	"newsletter",
	"order_confirmation",
	"password_reset",
] as const;

export type TemplateTypeName = (typeof TEMPLATE_TYPES)[number];

export const TEMPLATE_TYPE_DEFINITIONS: Record<
	TemplateTypeName,
	{
		label: string;
		description: string;
		supportsBlocks: boolean;
	}
> = {
	media_digest: {
		label: "Media Digest",
		description: "Flexible block-based email template for rich content",
		supportsBlocks: true,
	},
	welcome: {
		label: "Welcome",
		description: "Welcome email for new users",
		supportsBlocks: true,
	},
	newsletter: {
		label: "Newsletter",
		description: "Flexible newsletter template with custom blocks for articles and content",
		supportsBlocks: true,
	},
	order_confirmation: {
		label: "Order Confirmation",
		description: "Order confirmation email with items and totals",
		supportsBlocks: true,
	},
	password_reset: {
		label: "Password Reset",
		description: "Password reset email with secure link",
		supportsBlocks: true,
	},
};

export function getSampleBlocksForType(templateType: TemplateTypeName, subject?: string): Block[] {
	switch (templateType) {
		case "media_digest":
			return [
				{ type: "header", title: subject || "Media Digest", logoUrl: "" },
				{ type: "heading", level: "h2", text: "Today's Highlights" },
				{
					type: "text",
					value: "Here's what's new and noteworthy from your subscriptions.",
				},
				{
					type: "card_container",
					children: [
						{
							type: "card_header",
							children: [
								{ type: "heading", level: "h3", text: "Featured Article" },
							],
						},
						{
							type: "card_content",
							children: [
								{
									type: "image",
									url: "https://placehold.co/600x300/e5e5e5/999?text=Featured+Image",
									alt: "Featured image",
								},
								{
									type: "text",
									value: "A brief description of the featured content goes here.",
								},
							],
						},
						{
							type: "card_footer",
							children: [
								{ type: "button", text: "Read More", url: "#" },
							],
						},
					],
				},
				{ type: "divider" },
				{ type: "text", value: "Stay tuned for more updates!" },
				{
					type: "footer",
					companyName: "Your Company",
					unsubscribeUrl: "#",
					unsubscribeText: "Unsubscribe",
				},
			] as Block[];

		case "welcome":
			return [
				{ type: "header", title: "Welcome!" },
				{
					type: "heading",
					level: "h1",
					text: subject || "Welcome to Our Platform!",
				},
				{
					type: "text",
					value: "We're excited to have you join us. Here's what you can do to get started.",
				},
				{ type: "spacer", height: 16 },
				{
					type: "list",
					ordered: true,
					items: ["Complete your profile", "Explore our features", "Connect with the community"],
				},
				{ type: "button", text: "Get Started", url: "#" },
				{ type: "footer", companyName: "Your Company" },
			] as Block[];

		case "newsletter":
			return [
				{ type: "header", title: "Newsletter" },
				{ type: "heading", level: "h1", text: subject || "Monthly Newsletter" },
				{
					type: "text",
					value: "Here's what happened this month and what's coming up next.",
				},
				{ type: "heading", level: "h3", text: "Featured Story" },
				{
					type: "text",
					value: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
				},
				{ type: "divider" },
				{ type: "heading", level: "h3", text: "Upcoming Events" },
				{
					type: "list",
					ordered: false,
					items: ["Event One - Jan 15", "Event Two - Jan 22", "Event Three - Feb 1"],
				},
				{ type: "footer", companyName: "Your Company", unsubscribeUrl: "#" },
			] as Block[];

		case "order_confirmation":
			return [
				{ type: "header", title: "Order Confirmed" },
				{
					type: "heading",
					level: "h1",
					text: subject || "Thank You for Your Order!",
				},
				{
					type: "text",
					value: "Your order has been confirmed and is being processed.",
				},
				{ type: "spacer", height: 16 },
				{ type: "heading", level: "h3", text: "Order Details" },
				{
					type: "text",
					value: "Order #12345\nDate: January 10, 2025\nTotal: $99.99",
				},
				{ type: "button", text: "Track Order", url: "#" },
				{ type: "footer", companyName: "Your Company" },
			] as Block[];

		case "password_reset":
			return [
				{ type: "header", title: "Password Reset" },
				{
					type: "heading",
					level: "h2",
					text: subject || "Reset Your Password",
				},
				{
					type: "text",
					value:
						"We received a request to reset your password. Click the button below to create a new password.",
				},
				{ type: "button", text: "Reset Password", url: "#" },
				{ type: "spacer", height: 24 },
				{
					type: "text",
					value: "If you didn't request this, you can safely ignore this email.",
				},
				{ type: "footer", companyName: "Your Company" },
			] as Block[];

		default:
			return [];
	}
}
