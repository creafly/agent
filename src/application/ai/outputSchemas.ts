import { z } from "zod";
import { GOOGLE_FONTS, SOCIAL_PLATFORMS } from "@/blocks/constants";

export const GoogleFontSchema = z.enum(GOOGLE_FONTS);

export const FontWeightSchema = z.union([
	z.literal(100),
	z.literal(200),
	z.literal(300),
	z.literal(400),
	z.literal(500),
	z.literal(600),
	z.literal(700),
	z.literal(800),
	z.literal(900),
	z.literal("normal"),
	z.literal("bold"),
]);

export const TextAlignSchema = z.enum(["left", "center", "right", "justify"]);

const textStyleFields = {
	fontFamily: GoogleFontSchema.optional(),
	fontSize: z.number().optional(),
	fontWeight: FontWeightSchema.optional(),
	color: z.string().optional(),
	lineHeight: z.number().optional(),
	letterSpacing: z.number().optional(),
	textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
	textDecoration: z.enum(["none", "underline", "line-through"]).optional(),
	textAlign: TextAlignSchema.optional(),
};

const boxStyleFields = {
	backgroundColor: z.string().optional(),
	padding: z.union([z.number(), z.string()]).optional(),
	paddingTop: z.number().optional(),
	paddingBottom: z.number().optional(),
	paddingLeft: z.number().optional(),
	paddingRight: z.number().optional(),
	margin: z.union([z.number(), z.string()]).optional(),
	marginTop: z.number().optional(),
	marginBottom: z.number().optional(),
	borderRadius: z.number().optional(),
	borderWidth: z.number().optional(),
	borderColor: z.string().optional(),
	borderStyle: z.enum(["solid", "dashed", "dotted", "none"]).optional(),
};

export const TextStyleSchema = z.object(textStyleFields);

export const BoxStyleSchema = z.object(boxStyleFields);

export const ButtonStyleSchema = z.object({
	fontFamily: GoogleFontSchema.optional(),
	fontSize: z.number().optional(),
	fontWeight: FontWeightSchema.optional(),
	color: z.string().optional(),
	textTransform: z.enum(["none", "uppercase", "lowercase", "capitalize"]).optional(),
	backgroundColor: z.string().optional(),
	hoverBackgroundColor: z.string().optional(),
	padding: z.string().optional(),
	paddingX: z.number().optional(),
	paddingY: z.number().optional(),
	borderRadius: z.number().optional(),
	borderWidth: z.number().optional(),
	borderColor: z.string().optional(),
	fullWidth: z.boolean().optional(),
});

export const ImageStyleSchema = z.object({
	width: z.union([z.number(), z.string()]).optional(),
	height: z.union([z.number(), z.string()]).optional(),
	maxWidth: z.union([z.number(), z.string()]).optional(),
	borderRadius: z.number().optional(),
	objectFit: z.enum(["cover", "contain", "fill", "none"]).optional(),
	alignment: z.enum(["left", "center", "right"]).optional(),
});

export const LinkStyleSchema = z.object({
	color: z.string().optional(),
	hoverColor: z.string().optional(),
	textDecoration: z.enum(["none", "underline"]).optional(),
	fontWeight: FontWeightSchema.optional(),
});

export const TextBlockSchema = z.object({
	type: z.literal("text"),
	value: z.string(),
	style: z
		.object({
			...textStyleFields,
			...boxStyleFields,
		})
		.optional(),
});

export const ImageBlockSchema = z.object({
	type: z.literal("image"),
	url: z.string(),
	alt: z.string(),
	linkUrl: z.string().optional(),
	style: z
		.object({
			width: z.union([z.number(), z.string()]).optional(),
			height: z.union([z.number(), z.string()]).optional(),
			maxWidth: z.union([z.number(), z.string()]).optional(),
			objectFit: z.enum(["cover", "contain", "fill", "none"]).optional(),
			alignment: z.enum(["left", "center", "right"]).optional(),
			...boxStyleFields,
		})
		.optional(),
});

export const ButtonBlockSchema = z.object({
	type: z.literal("button"),
	text: z.string(),
	url: z.string(),
	style: ButtonStyleSchema.optional(),
});

export const SpacerBlockSchema = z.object({
	type: z.literal("spacer"),
	height: z.number().optional().default(16),
});

export const DividerBlockSchema = z.object({
	type: z.literal("divider"),
	style: z
		.object({
			color: z.string().optional(),
			thickness: z.number().optional(),
			width: z.string().optional(),
			margin: z.number().optional(),
		})
		.optional(),
});

export const HeadingBlockSchema = z.object({
	type: z.literal("heading"),
	level: z.enum(["h1", "h2", "h3", "h4", "h5", "h6"]),
	text: z.string(),
	style: z
		.object({
			...textStyleFields,
			...boxStyleFields,
		})
		.optional(),
});

export const ListBlockSchema = z.object({
	type: z.literal("list"),
	items: z.array(z.string()),
	ordered: z.boolean().optional().default(false),
	style: z
		.object({
			...textStyleFields,
			...boxStyleFields,
			bulletColor: z.string().optional(),
			bulletSize: z.number().optional(),
			itemSpacing: z.number().optional(),
		})
		.optional(),
});

export const SocialPlatformSchema = z.enum(SOCIAL_PLATFORMS);

export const SocialLinkSchema = z.object({
	platform: SocialPlatformSchema,
	url: z.string(),
	icon: z.string().optional(),
});

export const SocialBlockSchema = z.object({
	type: z.literal("social"),
	links: z.array(SocialLinkSchema),
	style: z
		.object({
			align: TextAlignSchema.optional(),
			iconSize: z.number().optional(),
			iconColor: z.string().optional(),
			gap: z.number().optional(),
			backgroundColor: z.string().optional(),
			borderRadius: z.number().optional(),
		})
		.optional(),
});

export const NavLinkSchema = z.object({
	text: z.string(),
	url: z.string(),
});

export const FooterLinkSchema = z.object({
	text: z.string(),
	url: z.string(),
});

export const FooterBlockSchema = z.object({
	type: z.literal("footer"),
	companyName: z.string(),
	address: z.string().optional(),
	unsubscribeUrl: z.string().optional(),
	unsubscribeText: z.string().optional().default("Unsubscribe"),
	links: z.array(FooterLinkSchema).optional().default([]),
	style: z
		.object({
			...boxStyleFields,
			textColor: z.string().optional(),
			linkColor: z.string().optional(),
			fontSize: z.number().optional(),
			fontFamily: GoogleFontSchema.optional(),
		})
		.optional(),
});

export const HeaderBlockSchema = z.object({
	type: z.literal("header"),
	logoUrl: z.string().optional(),
	logoAlt: z.string().optional().default("Logo"),
	logoWidth: z.number().optional().default(120),
	title: z.string().optional(),
	navLinks: z.array(NavLinkSchema).optional().default([]),
	style: z
		.object({
			...boxStyleFields,
			align: TextAlignSchema.optional(),
			titleStyle: TextStyleSchema.optional(),
			navLinkStyle: LinkStyleSchema.optional(),
		})
		.optional(),
});

export const CardBlockSchema = z.object({
	type: z.literal("card"),
	imageUrl: z.string().optional(),
	imageAlt: z.string().optional(),
	title: z.string(),
	description: z.string().optional(),
	ctaText: z.string().optional(),
	ctaUrl: z.string().optional(),
	layout: z.enum(["vertical", "horizontal"]).optional().default("vertical"),
	style: z
		.object({
			...boxStyleFields,
			imageStyle: ImageStyleSchema.optional(),
			titleStyle: TextStyleSchema.optional(),
			descriptionStyle: TextStyleSchema.optional(),
			ctaStyle: ButtonStyleSchema.optional(),
		})
		.optional(),
});

export const BaseBlockSchema = z.discriminatedUnion("type", [
	TextBlockSchema,
	ImageBlockSchema,
	ButtonBlockSchema,
	SpacerBlockSchema,
	DividerBlockSchema,
	HeadingBlockSchema,
	ListBlockSchema,
	SocialBlockSchema,
	FooterBlockSchema,
	HeaderBlockSchema,
	CardBlockSchema,
]);

export const BlockSchema: z.ZodType<any> = z.lazy(() =>
	z.discriminatedUnion("type", [
		TextBlockSchema,
		ImageBlockSchema,
		ButtonBlockSchema,
		SpacerBlockSchema,
		DividerBlockSchema,
		HeadingBlockSchema,
		ListBlockSchema,
		SocialBlockSchema,
		CardBlockSchema,
		FooterBlockSchema,
		HeaderBlockSchema,
		SectionBlockSchema,
		ConditionalBlockSchema,
		GridWrapperBlockSchema,
		FlexWrapperBlockSchema,
		LinkBlockSchema,
		IconBlockSchema,
		CardContainerBlockSchema,
		CardHeaderBlockSchema,
		CardContentBlockSchema,
		CardFooterBlockSchema,
		QuoteBlockSchema,
		CalloutBlockSchema,
		BadgeBlockSchema,
	])
);

export const SectionBlockSchema = z.object({
	type: z.literal("section"),
	blocks: z.lazy(() => z.array(BlockSchema)),
	style: BoxStyleSchema.optional(),
});

export const ConditionalBlockSchema = z.object({
	type: z.literal("conditional"),
	condition: z.string(),
	showIf: z.lazy(() => z.array(BlockSchema)),
	showElse: z
		.lazy(() => z.array(BlockSchema))
		.optional()
		.default([]),
});

export const GridWrapperBlockSchema = z.object({
	type: z.literal("grid_wrapper"),
	columns: z.number().min(1).max(12),
	blocks: z.lazy(() => z.array(BlockSchema)),
	style: z
		.object({
			...boxStyleFields,
			gap: z.number().optional(),
			columnGap: z.number().optional(),
			rowGap: z.number().optional(),
		})
		.optional(),
});

export const FlexWrapperBlockSchema = z.object({
	type: z.literal("flex_wrapper"),
	direction: z.enum(["row", "column"]),
	blocks: z.lazy(() => z.array(BlockSchema)),
	style: z
		.object({
			...boxStyleFields,
			gap: z.number().optional(),
			align: z.enum(["start", "center", "end", "stretch"]).optional(),
			justify: z.enum(["start", "center", "end", "between", "around"]).optional(),
			wrap: z.boolean().optional(),
		})
		.optional(),
});

export const IconStyleSchema = z.object({
	size: z.number().optional(),
	color: z.string().optional(),
	opacity: z.number().optional(),
	margin: z.union([z.number(), z.string()]).optional(),
});

export const LinkBlockSchema = z.object({
	type: z.literal("link"),
	url: z.string(),
	text: z.string().optional(),
	children: z.lazy(() => z.array(BlockSchema)).optional(),
	style: z
		.object({
			...textStyleFields,
			...boxStyleFields,
			display: z.enum(["inline", "inline-block", "block"]).optional(),
		})
		.optional(),
});

export const IconBlockSchema = z.object({
	type: z.literal("icon"),
	name: z.string().optional().describe("Built-in icon name (twitter, mail, check, etc.)"),
	url: z.string().optional().describe("Custom icon URL (use if name is not provided)"),
	alt: z.string().optional(),
	style: IconStyleSchema.optional(),
});

export const CardContainerBlockSchema = z.object({
	type: z.literal("card_container"),
	children: z.lazy(() => z.array(BlockSchema)),
	style: z
		.object({
			...boxStyleFields,
			shadow: z.enum(["none", "sm", "md", "lg"]).optional(),
		})
		.optional(),
});

export const CardHeaderBlockSchema = z.object({
	type: z.literal("card_header"),
	children: z.lazy(() => z.array(BlockSchema)),
	style: BoxStyleSchema.optional(),
});

export const CardContentBlockSchema = z.object({
	type: z.literal("card_content"),
	children: z.lazy(() => z.array(BlockSchema)),
	style: BoxStyleSchema.optional(),
});

export const CardFooterBlockSchema = z.object({
	type: z.literal("card_footer"),
	children: z.lazy(() => z.array(BlockSchema)),
	style: z
		.object({
			...boxStyleFields,
			align: z.enum(["left", "center", "right", "between"]).optional(),
		})
		.optional(),
});

export const QuoteBlockSchema = z.object({
	type: z.literal("quote"),
	text: z.string(),
	author: z.string().optional(),
	authorTitle: z.string().optional(),
	style: z
		.object({
			...textStyleFields,
			...boxStyleFields,
			borderLeftColor: z.string().optional(),
			borderLeftWidth: z.number().optional(),
			authorStyle: TextStyleSchema.optional(),
		})
		.optional(),
});

export const CalloutBlockSchema = z.object({
	type: z.literal("callout"),
	variant: z.enum(["info", "warning", "success", "error"]),
	title: z.string().optional(),
	children: z.lazy(() => z.array(BlockSchema)),
	icon: z.string().optional().describe("Custom icon URL (optional, uses default based on variant)"),
	style: z
		.object({
			...boxStyleFields,
			titleStyle: TextStyleSchema.optional(),
		})
		.optional(),
});

export const BadgeBlockSchema = z.object({
	type: z.literal("badge"),
	text: z.string(),
	variant: z.enum(["default", "primary", "secondary", "success", "warning", "error"]).optional(),
	style: z
		.object({
			...textStyleFields,
			backgroundColor: z.string().optional(),
			padding: z.string().optional(),
			borderRadius: z.number().optional(),
		})
		.optional(),
});

export const WelcomeSchema = z.object({
	template: z.literal("welcome"),
	subject: z.string(),
	summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
	props: z.object({
		username: z.string(),
		actionUrl: z.string(),
	}),
});

export const MediaDigestSchema = z.object({
	template: z.literal("media_digest"),
	subject: z.string(),
	summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
	props: z.object({
		username: z.string(),
		blocks: z.array(BlockSchema),
	}),
});

export const OrderItemSchema = z.object({
	name: z.string(),
	quantity: z.number(),
	price: z.string(),
});

export const OrderConfirmationSchema = z.object({
	template: z.literal("order_confirmation"),
	subject: z.string(),
	summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
	props: z.object({
		customerName: z.string(),
		orderId: z.string(),
		orderDate: z.string(),
		items: z.array(OrderItemSchema),
		subtotal: z.string(),
		shipping: z.string(),
		total: z.string(),
		trackingUrl: z.string().optional(),
		brandName: z.string().optional(),
		primaryColor: z.string().optional(),
		logoUrl: z.string().optional(),
	}),
});

export const PasswordResetSchema = z.object({
	template: z.literal("password_reset"),
	subject: z.string(),
	summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
	props: z.object({
		username: z.string(),
		resetUrl: z.string(),
		expiryHours: z.number().optional(),
		brandName: z.string().optional(),
		primaryColor: z.string().optional(),
		logoUrl: z.string().optional(),
	}),
});

export const ArticleSchema = z.object({
	title: z.string(),
	excerpt: z.string(),
	url: z.string(),
	imageUrl: z.string().optional(),
	category: z.string().optional(),
});

export const NewsletterSchema = z.object({
	template: z.literal("newsletter"),
	subject: z.string(),
	summary: z.string().describe("Brief summary of what was created (1-2 sentences)"),
	props: z.object({
		subscriberName: z.string().optional(),
		issueNumber: z.string().optional(),
		date: z.string(),
		articles: z.array(ArticleSchema),
		unsubscribeUrl: z.string(),
		brandName: z.string().optional(),
		primaryColor: z.string().optional(),
		logoUrl: z.string().optional(),
		tagline: z.string().optional(),
	}),
});

export const EmailAgentOutputSchema = z.discriminatedUnion("template", [
	WelcomeSchema,
	MediaDigestSchema,
	OrderConfirmationSchema,
	PasswordResetSchema,
	NewsletterSchema,
]);

export type EmailAgentOutput = z.infer<typeof EmailAgentOutputSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type GoogleFont = z.infer<typeof GoogleFontSchema>;
export type TextStyle = z.infer<typeof TextStyleSchema>;
export type BoxStyle = z.infer<typeof BoxStyleSchema>;
export type ButtonStyle = z.infer<typeof ButtonStyleSchema>;
export type ImageStyle = z.infer<typeof ImageStyleSchema>;
export type OrderItem = z.infer<typeof OrderItemSchema>;
export type Article = z.infer<typeof ArticleSchema>;
export type WelcomeOutput = z.infer<typeof WelcomeSchema>;
export type MediaDigestOutput = z.infer<typeof MediaDigestSchema>;
export type OrderConfirmationOutput = z.infer<typeof OrderConfirmationSchema>;
export type PasswordResetOutput = z.infer<typeof PasswordResetSchema>;
export type NewsletterOutput = z.infer<typeof NewsletterSchema>;
