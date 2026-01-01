import { describe, it, expect } from "vitest";
import { render } from "@react-email/render";
import { LinkBlockComponent } from "@/blocks/components/LinkBlock";
import { IconBlockComponent } from "@/blocks/components/IconBlock";
import { CardContainerBlockComponent } from "@/blocks/components/CardContainer";
import { CardHeaderBlockComponent } from "@/blocks/components/CardHeader";
import { CardContentBlockComponent } from "@/blocks/components/CardContent";
import { CardFooterBlockComponent } from "@/blocks/components/CardFooter";
import { QuoteBlockComponent } from "@/blocks/components/QuoteBlock";
import { CalloutBlockComponent } from "@/blocks/components/CalloutBlock";
import { BadgeBlockComponent } from "@/blocks/components/BadgeBlock";
import {
	LinkBlock,
	IconBlock,
	CardContainerBlock,
	CardHeaderBlock,
	CardContentBlock,
	CardFooterBlock,
	QuoteBlock,
	CalloutBlock,
	BadgeBlock,
} from "@/blocks/types";

describe("LinkBlock", () => {
	it("renders a simple text link", async () => {
		const link: LinkBlock = {
			type: "link",
			url: "https://example.com",
			text: "Click here",
		};

		const html = await render(<LinkBlockComponent {...link} />);

		expect(html).toContain("Click here");
		expect(html).toContain("https://example.com");
		expect(html).not.toContain("[object Object]");
	});

	it("renders a link with children blocks", async () => {
		const link: LinkBlock = {
			type: "link",
			url: "https://twitter.com/user",
			children: [{ type: "icon", name: "twitter" }],
		};

		const html = await render(<LinkBlockComponent {...link} />);

		expect(html).toContain("https://twitter.com/user");
		expect(html).not.toContain("[object Object]");
	});

	it("applies custom styles", async () => {
		const link: LinkBlock = {
			type: "link",
			url: "https://example.com",
			text: "Styled Link",
			style: {
				color: "#3b82f6",
				textDecoration: "none",
			},
		};

		const html = await render(<LinkBlockComponent {...link} />);

		expect(html).toContain("Styled Link");
		expect(html).toContain("#3b82f6");
	});
});

describe("IconBlock", () => {
	it("renders a built-in icon by name", async () => {
		const icon: IconBlock = {
			type: "icon",
			name: "twitter",
			alt: "Twitter",
		};

		const html = await render(<IconBlockComponent {...icon} />);

		expect(html).toBeDefined();
		expect(html).not.toContain("[object Object]");
	});

	it("renders a custom icon URL", async () => {
		const icon: IconBlock = {
			type: "icon",
			url: "https://example.com/icon.svg",
			alt: "Custom Icon",
		};

		const html = await render(<IconBlockComponent {...icon} />);

		expect(html).toContain("https://example.com/icon.svg");
		expect(html).toContain("Custom Icon");
	});

	it("applies size and color styles", async () => {
		const icon: IconBlock = {
			type: "icon",
			name: "mail",
			style: {
				size: 32,
				color: "#ef4444",
			},
		};

		const html = await render(<IconBlockComponent {...icon} />);

		expect(html).toBeDefined();
	});
});

describe("Composable Card Blocks", () => {
	it("renders CardContainer with children", async () => {
		const card: CardContainerBlock = {
			type: "card_container",
			children: [{ type: "text", value: "Card Content" }],
		};

		const html = await render(<CardContainerBlockComponent {...card} />);

		expect(html).toContain("Card Content");
		expect(html).not.toContain("[object Object]");
	});

	it("renders CardHeader", async () => {
		const header: CardHeaderBlock = {
			type: "card_header",
			children: [{ type: "heading", level: "h3", text: "Card Title" }],
		};

		const html = await render(<CardHeaderBlockComponent {...header} />);

		expect(html).toContain("Card Title");
		expect(html).not.toContain("[object Object]");
	});

	it("renders CardContent", async () => {
		const content: CardContentBlock = {
			type: "card_content",
			children: [{ type: "text", value: "Main content here" }],
		};

		const html = await render(<CardContentBlockComponent {...content} />);

		expect(html).toContain("Main content here");
		expect(html).not.toContain("[object Object]");
	});

	it("renders CardFooter with alignment", async () => {
		const footer: CardFooterBlock = {
			type: "card_footer",
			children: [{ type: "button", text: "Action", url: "https://example.com" }],
			style: { align: "right" },
		};

		const html = await render(<CardFooterBlockComponent {...footer} />);

		expect(html).toContain("Action");
		expect(html).not.toContain("[object Object]");
	});

	it("renders a complete composable card", async () => {
		const card: CardContainerBlock = {
			type: "card_container",
			children: [
				{
					type: "card_header",
					children: [{ type: "heading", level: "h3", text: "Product Card" }],
				},
				{
					type: "card_content",
					children: [
						{ type: "text", value: "This is a great product!" },
						{ type: "image", url: "https://example.com/product.jpg", alt: "Product" },
					],
				},
				{
					type: "card_footer",
					children: [
						{ type: "badge", text: "NEW", variant: "success" },
						{ type: "button", text: "Buy Now", url: "https://example.com/buy" },
					],
					style: { align: "between" },
				},
			],
			style: { shadow: "lg" },
		};

		const html = await render(<CardContainerBlockComponent {...card} />);

		expect(html).toContain("Product Card");
		expect(html).toContain("This is a great product!");
		expect(html).toContain("NEW");
		expect(html).toContain("Buy Now");
		expect(html).not.toContain("[object Object]");
	});
});

describe("QuoteBlock", () => {
	it("renders a simple quote", async () => {
		const quote: QuoteBlock = {
			type: "quote",
			text: "The best way to predict the future is to create it.",
		};

		const html = await render(<QuoteBlockComponent {...quote} />);

		expect(html).toContain("The best way to predict the future is to create it.");
		expect(html).not.toContain("[object Object]");
	});

	it("renders a quote with author", async () => {
		const quote: QuoteBlock = {
			type: "quote",
			text: "Stay hungry, stay foolish.",
			author: "Steve Jobs",
			authorTitle: "Co-founder, Apple",
		};

		const html = await render(<QuoteBlockComponent {...quote} />);

		expect(html).toContain("Stay hungry, stay foolish.");
		expect(html).toContain("Steve Jobs");
		expect(html).toContain("Co-founder, Apple");
	});

	it("applies custom styles", async () => {
		const quote: QuoteBlock = {
			type: "quote",
			text: "Styled quote",
			style: {
				borderLeftColor: "#3b82f6",
				color: "#333333",
			},
		};

		const html = await render(<QuoteBlockComponent {...quote} />);

		expect(html).toContain("Styled quote");
	});
});

describe("CalloutBlock", () => {
	const variants: Array<"info" | "warning" | "success" | "error"> = [
		"info",
		"warning",
		"success",
		"error",
	];

	variants.forEach((variant) => {
		it(`renders ${variant} callout`, async () => {
			const callout: CalloutBlock = {
				type: "callout",
				variant,
				title: `${variant.charAt(0).toUpperCase() + variant.slice(1)} Title`,
				children: [{ type: "text", value: `This is a ${variant} message.` }],
			};

			const html = await render(<CalloutBlockComponent {...callout} />);

			expect(html).toContain(`${variant.charAt(0).toUpperCase() + variant.slice(1)} Title`);
			expect(html).toContain(`This is a ${variant} message.`);
			expect(html).not.toContain("[object Object]");
		});
	});

	it("renders callout without title", async () => {
		const callout: CalloutBlock = {
			type: "callout",
			variant: "info",
			children: [{ type: "text", value: "No title callout" }],
		};

		const html = await render(<CalloutBlockComponent {...callout} />);

		expect(html).toContain("No title callout");
	});
});

describe("BadgeBlock", () => {
	const variants: Array<"default" | "primary" | "secondary" | "success" | "warning" | "error"> = [
		"default",
		"primary",
		"secondary",
		"success",
		"warning",
		"error",
	];

	variants.forEach((variant) => {
		it(`renders ${variant} badge`, async () => {
			const badge: BadgeBlock = {
				type: "badge",
				text: variant.toUpperCase(),
				variant,
			};

			const html = await render(<BadgeBlockComponent {...badge} />);

			expect(html).toContain(variant.toUpperCase());
			expect(html).not.toContain("[object Object]");
		});
	});

	it("applies custom styles to badge", async () => {
		const badge: BadgeBlock = {
			type: "badge",
			text: "Custom",
			style: {
				backgroundColor: "#8b5cf6",
				color: "#ffffff",
				borderRadius: 12,
			},
		};

		const html = await render(<BadgeBlockComponent {...badge} />);

		expect(html).toContain("Custom");
		expect(html).toContain("#8b5cf6");
	});
});

describe("Integration: Social Links Pattern", () => {
	it("renders social links using link + icon + flex_wrapper pattern", async () => {
		const link1: LinkBlock = {
			type: "link",
			url: "https://twitter.com/user",
			children: [{ type: "icon", name: "twitter" }],
		};

		const link2: LinkBlock = {
			type: "link",
			url: "https://github.com/user",
			children: [{ type: "icon", name: "github" }],
		};

		const html1 = await render(<LinkBlockComponent {...link1} />);
		const html2 = await render(<LinkBlockComponent {...link2} />);

		expect(html1).toContain("https://twitter.com/user");
		expect(html2).toContain("https://github.com/user");
		expect(html1).not.toContain("[object Object]");
		expect(html2).not.toContain("[object Object]");
	});
});
