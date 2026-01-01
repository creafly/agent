import type { GoogleFontName, SocialPlatformName } from "./constants";

export type GoogleFont = GoogleFontName;

export type FontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | "normal" | "bold";

export type TextAlign = "left" | "center" | "right" | "justify";

export interface TextStyle {
	fontFamily?: GoogleFont;
	fontSize?: number;
	fontWeight?: FontWeight;
	color?: string;
	lineHeight?: number;
	letterSpacing?: number;
	textTransform?: "none" | "uppercase" | "lowercase" | "capitalize";
	textDecoration?: "none" | "underline" | "line-through";
	textAlign?: TextAlign;
}

export interface BoxStyle {
	backgroundColor?: string;
	padding?: number | string;
	paddingTop?: number;
	paddingBottom?: number;
	paddingLeft?: number;
	paddingRight?: number;
	margin?: number | string;
	marginTop?: number;
	marginBottom?: number;
	borderRadius?: number;
	borderWidth?: number;
	borderColor?: string;
	borderStyle?: "solid" | "dashed" | "dotted" | "none";
}

export interface ButtonStyle extends TextStyle {
	backgroundColor?: string;
	hoverBackgroundColor?: string;
	padding?: string;
	paddingX?: number;
	paddingY?: number;
	borderRadius?: number;
	borderWidth?: number;
	borderColor?: string;
	fullWidth?: boolean;
}

export interface ImageStyle {
	width?: number | string;
	height?: number | string;
	maxWidth?: number | string;
	borderRadius?: number;
	objectFit?: "cover" | "contain" | "fill" | "none";
	alignment?: "left" | "center" | "right";
}

export interface LinkStyle {
	color?: string;
	hoverColor?: string;
	textDecoration?: "none" | "underline";
	fontWeight?: FontWeight;
}

export interface IconStyle {
	size?: number;
	color?: string;
	opacity?: number;
	margin?: number | string;
}

export type TextBlock = {
	type: "text";
	value: string;
	style?: TextStyle & BoxStyle;
};

export type ImageBlock = {
	type: "image";
	url: string;
	alt: string;
	linkUrl?: string;
	style?: ImageStyle & BoxStyle;
};

export type ButtonBlock = {
	type: "button";
	text: string;
	url: string;
	style?: ButtonStyle;
};

export type SpacerBlock = {
	type: "spacer";
	height?: number;
};

export type DividerBlock = {
	type: "divider";
	style?: {
		color?: string;
		thickness?: number;
		width?: string;
		margin?: number;
	};
};

export type HeadingBlock = {
	type: "heading";
	level: "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
	text: string;
	style?: TextStyle & BoxStyle;
};

export type ListBlock = {
	type: "list";
	items: string[];
	ordered?: boolean;
	style?: TextStyle &
		BoxStyle & {
			bulletColor?: string;
			bulletSize?: number;
			itemSpacing?: number;
		};
};

export type SocialPlatform = SocialPlatformName;

export type SocialLink = {
	platform: SocialPlatform;
	url: string;
	icon?: string;
};

/**
 * @deprecated Use LinkBlock + IconBlock + FlexWrapper instead for more flexibility
 */
export type SocialBlock = {
	type: "social";
	links: SocialLink[];
	style?: {
		align?: TextAlign;
		iconSize?: number;
		iconColor?: string;
		gap?: number;
		backgroundColor?: string;
		borderRadius?: number;
	};
};

/**
 * LinkBlock - базовый примитив для ссылок.
 * Может содержать текст или вложенные блоки (иконки, текст и т.д.)
 *
 * Примеры:
 * - Текстовая ссылка: { type: "link", url: "...", text: "Click" }
 * - Ссылка с иконкой: { type: "link", url: "...", children: [{ type: "icon", name: "mail" }] }
 */
export type LinkBlock = {
	type: "link";
	url: string;
	text?: string;
	children?: Block[];
	style?: TextStyle &
		BoxStyle & {
			display?: "inline" | "inline-block" | "block";
		};
};

/**
 * IconBlock - примитив для иконок.
 * Поддерживает встроенные иконки (social + lucide) и кастомные URL.
 *
 * Примеры:
 * - Встроенная: { type: "icon", name: "twitter" }
 * - Кастомная: { type: "icon", url: "https://..." }
 */
export type IconBlock = {
	type: "icon";
	name?: string;
	url?: string;
	alt?: string;
	style?: IconStyle;
};

export type NavLink = {
	text: string;
	url: string;
};

export type FooterLink = {
	text: string;
	url: string;
};

export type FooterBlock = {
	type: "footer";
	companyName: string;
	address?: string;
	unsubscribeUrl?: string;
	unsubscribeText?: string;
	links?: FooterLink[];
	style?: BoxStyle & {
		textColor?: string;
		linkColor?: string;
		fontSize?: number;
		fontFamily?: GoogleFont;
	};
};

export type HeaderBlock = {
	type: "header";
	logoUrl?: string;
	logoAlt?: string;
	logoWidth?: number;
	title?: string;
	navLinks?: NavLink[];
	style?: BoxStyle & {
		align?: TextAlign;
		titleStyle?: TextStyle;
		navLinkStyle?: LinkStyle;
	};
};

/**
 * @deprecated Use Card + CardHeader + CardContent + CardFooter for more flexibility
 */
export type CardBlock = {
	type: "card";
	imageUrl?: string;
	imageAlt?: string;
	title: string;
	description?: string;
	ctaText?: string;
	ctaUrl?: string;
	layout?: "vertical" | "horizontal";
	style?: BoxStyle & {
		imageStyle?: ImageStyle;
		titleStyle?: TextStyle;
		descriptionStyle?: TextStyle;
		ctaStyle?: ButtonStyle;
	};
};

/**
 * Card - контейнер карточки, содержит вложенные блоки.
 * Аналог shadcn Card - просто styled контейнер.
 *
 * Пример:
 * {
 *   type: "card_container",
 *   children: [
 *     { type: "card_header", children: [...] },
 *     { type: "card_content", children: [...] },
 *     { type: "card_footer", children: [...] }
 *   ]
 * }
 */
export type CardContainerBlock = {
	type: "card_container";
	children: Block[];
	style?: BoxStyle & {
		shadow?: "none" | "sm" | "md" | "lg";
	};
};

/**
 * CardHeader - верхняя часть карточки
 */
export type CardHeaderBlock = {
	type: "card_header";
	children: Block[];
	style?: BoxStyle;
};

/**
 * CardContent - основное содержимое карточки
 */
export type CardContentBlock = {
	type: "card_content";
	children: Block[];
	style?: BoxStyle;
};

/**
 * CardFooter - нижняя часть карточки
 */
export type CardFooterBlock = {
	type: "card_footer";
	children: Block[];
	style?: BoxStyle & {
		align?: "left" | "center" | "right" | "between";
	};
};

/**
 * QuoteBlock - блок цитаты
 */
export type QuoteBlock = {
	type: "quote";
	text: string;
	author?: string;
	authorTitle?: string;
	style?: BoxStyle &
		TextStyle & {
			borderLeftColor?: string;
			borderLeftWidth?: number;
			authorStyle?: TextStyle;
		};
};

/**
 * CalloutBlock - выделенный блок для важной информации
 */
export type CalloutBlock = {
	type: "callout";
	variant: "info" | "warning" | "success" | "error";
	title?: string;
	children: Block[];
	icon?: string;
	style?: BoxStyle & {
		titleStyle?: TextStyle;
	};
};

/**
 * BadgeBlock - метка/бейдж
 */
export type BadgeBlock = {
	type: "badge";
	text: string;
	variant?: "default" | "primary" | "secondary" | "success" | "warning" | "error";
	style?: TextStyle & {
		backgroundColor?: string;
		padding?: string;
		borderRadius?: number;
	};
};

export type SectionBlock = {
	type: "section";
	blocks: Block[];
	style?: BoxStyle;
};

export type ConditionalBlock = {
	type: "conditional";
	condition: string;
	showIf: Block[];
	showElse?: Block[];
};

export type GridWrapperBlock = {
	type: "grid_wrapper";
	columns: number;
	blocks: Block[];
	style?: BoxStyle & {
		gap?: number;
		columnGap?: number;
		rowGap?: number;
	};
};

export type FlexWrapperBlock = {
	type: "flex_wrapper";
	direction: "row" | "column";
	blocks: Block[];
	style?: BoxStyle & {
		gap?: number;
		align?: "start" | "center" | "end" | "stretch";
		justify?: "start" | "center" | "end" | "between" | "around";
		wrap?: boolean;
	};
};

export type Block =
	| TextBlock
	| ImageBlock
	| ButtonBlock
	| SpacerBlock
	| DividerBlock
	| HeadingBlock
	| ListBlock
	| SocialBlock
	| FooterBlock
	| HeaderBlock
	| CardBlock
	| SectionBlock
	| ConditionalBlock
	| GridWrapperBlock
	| FlexWrapperBlock
	| LinkBlock
	| IconBlock
	| CardContainerBlock
	| CardHeaderBlock
	| CardContentBlock
	| CardFooterBlock
	| QuoteBlock
	| CalloutBlock
	| BadgeBlock;

export type BlockType = Block["type"];

export function getGoogleFontUrl(fonts: GoogleFont[]): string {
	const fontParams = fonts
		.map((font) => font.replace(/ /g, "+"))
		.map((font) => `family=${font}:wght@100;200;300;400;500;600;700;800;900`)
		.join("&");
	return `https://fonts.googleapis.com/css2?${fontParams}&display=swap`;
}

export function getFontFamily(font?: GoogleFont): string {
	if (!font) return "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
	return `'${font}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
}

export function toStyleObject(textStyle?: TextStyle, boxStyle?: BoxStyle): React.CSSProperties {
	const style: React.CSSProperties = {};

	if (textStyle) {
		if (textStyle.fontFamily) style.fontFamily = getFontFamily(textStyle.fontFamily);
		if (textStyle.fontSize) style.fontSize = `${textStyle.fontSize}px`;
		if (textStyle.fontWeight) style.fontWeight = textStyle.fontWeight;
		if (textStyle.color) style.color = textStyle.color;
		if (textStyle.lineHeight) style.lineHeight = textStyle.lineHeight;
		if (textStyle.letterSpacing) style.letterSpacing = `${textStyle.letterSpacing}px`;
		if (textStyle.textTransform) style.textTransform = textStyle.textTransform;
		if (textStyle.textDecoration) style.textDecoration = textStyle.textDecoration;
		if (textStyle.textAlign) style.textAlign = textStyle.textAlign;
	}

	if (boxStyle) {
		if (boxStyle.backgroundColor) style.backgroundColor = boxStyle.backgroundColor;
		if (boxStyle.padding)
			style.padding =
				typeof boxStyle.padding === "number" ? `${boxStyle.padding}px` : boxStyle.padding;
		if (boxStyle.paddingTop) style.paddingTop = `${boxStyle.paddingTop}px`;
		if (boxStyle.paddingBottom) style.paddingBottom = `${boxStyle.paddingBottom}px`;
		if (boxStyle.paddingLeft) style.paddingLeft = `${boxStyle.paddingLeft}px`;
		if (boxStyle.paddingRight) style.paddingRight = `${boxStyle.paddingRight}px`;
		if (boxStyle.margin)
			style.margin = typeof boxStyle.margin === "number" ? `${boxStyle.margin}px` : boxStyle.margin;
		if (boxStyle.marginTop) style.marginTop = `${boxStyle.marginTop}px`;
		if (boxStyle.marginBottom) style.marginBottom = `${boxStyle.marginBottom}px`;
		if (boxStyle.borderRadius) style.borderRadius = `${boxStyle.borderRadius}px`;
		if (boxStyle.borderWidth) style.borderWidth = `${boxStyle.borderWidth}px`;
		if (boxStyle.borderColor) style.borderColor = boxStyle.borderColor;
		if (boxStyle.borderStyle) style.borderStyle = boxStyle.borderStyle;
	}

	return style;
}
