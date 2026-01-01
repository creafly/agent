import { describe, it, expect } from "vitest";
import { render } from "@react-email/render";
import { GridWrapperComponent } from "@/blocks/components/GridWrapper";
import { FlexWrapperComponent } from "@/blocks/components/FlexWrapper";
import {
	GridWrapperBlock,
	FlexWrapperBlock,
	TextBlock,
	ImageBlock,
	ButtonBlock,
} from "@/blocks/types";

describe("GridWrapper", () => {
	it("renders nested blocks correctly", async () => {
		const textBlock: TextBlock = {
			type: "text",
			value: "Hello World",
		};

		const imageBlock: ImageBlock = {
			type: "image",
			url: "https://example.com/image.png",
			alt: "Test Image",
		};

		const gridBlock: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks: [textBlock, imageBlock],
		};

		const html = await render(<GridWrapperComponent {...gridBlock} />);

		expect(html).toContain("Hello World");
		expect(html).toContain("https://example.com/image.png");
		expect(html).not.toContain("[object Object]");
	});

	it("handles empty blocks array", async () => {
		const gridBlock: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks: [],
		};

		const html = await render(<GridWrapperComponent {...gridBlock} />);

		expect(html).not.toContain("[object Object]");
		expect(html).toBeDefined();
	});

	it("renders multiple rows correctly", async () => {
		const blocks: TextBlock[] = [
			{ type: "text", value: "Block 1" },
			{ type: "text", value: "Block 2" },
			{ type: "text", value: "Block 3" },
			{ type: "text", value: "Block 4" },
		];

		const gridBlock: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks,
		};

		const html = await render(<GridWrapperComponent {...gridBlock} />);

		expect(html).toContain("Block 1");
		expect(html).toContain("Block 2");
		expect(html).toContain("Block 3");
		expect(html).toContain("Block 4");
	});

	it("applies styles correctly", async () => {
		const gridBlock: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks: [{ type: "text", value: "Styled" }],
			style: {
				backgroundColor: "#f0f0f0",
				padding: 20,
				gap: 16,
			},
		};

		const html = await render(<GridWrapperComponent {...gridBlock} />);

		expect(html).toContain("Styled");
		expect(html).toContain("#f0f0f0");
	});
});

describe("FlexWrapper", () => {
	it("renders nested blocks in row direction", async () => {
		const textBlock: TextBlock = {
			type: "text",
			value: "Flex Text",
		};

		const buttonBlock: ButtonBlock = {
			type: "button",
			text: "Click Me",
			url: "https://example.com",
		};

		const flexBlock: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "row",
			blocks: [textBlock, buttonBlock],
		};

		const html = await render(<FlexWrapperComponent {...flexBlock} />);

		expect(html).toContain("Flex Text");
		expect(html).toContain("Click Me");
		expect(html).not.toContain("[object Object]");
	});

	it("renders nested blocks in column direction", async () => {
		const blocks: TextBlock[] = [
			{ type: "text", value: "Column 1" },
			{ type: "text", value: "Column 2" },
		];

		const flexBlock: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "column",
			blocks,
		};

		const html = await render(<FlexWrapperComponent {...flexBlock} />);

		expect(html).toContain("Column 1");
		expect(html).toContain("Column 2");
		expect(html).not.toContain("[object Object]");
	});

	it("handles empty blocks array", async () => {
		const flexBlock: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "row",
			blocks: [],
		};

		const html = await render(<FlexWrapperComponent {...flexBlock} />);

		expect(html).not.toContain("[object Object]");
		expect(html).toBeDefined();
	});

	it("applies alignment and justify styles", async () => {
		const flexBlock: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "row",
			blocks: [{ type: "text", value: "Aligned" }],
			style: {
				align: "center",
				justify: "between",
				gap: 20,
			},
		};

		const html = await render(<FlexWrapperComponent {...flexBlock} />);

		expect(html).toContain("Aligned");
	});
});

describe("Nested Wrappers", () => {
	it("renders FlexWrapper inside GridWrapper", async () => {
		const innerFlex: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "row",
			blocks: [{ type: "text", value: "Inner Text" }],
		};

		const gridBlock: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks: [innerFlex, { type: "text", value: "Outer Text" }],
		};

		const html = await render(<GridWrapperComponent {...gridBlock} />);

		expect(html).toContain("Inner Text");
		expect(html).toContain("Outer Text");
		expect(html).not.toContain("[object Object]");
	});

	it("renders GridWrapper inside FlexWrapper", async () => {
		const innerGrid: GridWrapperBlock = {
			type: "grid_wrapper",
			columns: 2,
			blocks: [
				{ type: "text", value: "Grid Item 1" },
				{ type: "text", value: "Grid Item 2" },
			],
		};

		const flexBlock: FlexWrapperBlock = {
			type: "flex_wrapper",
			direction: "column",
			blocks: [innerGrid, { type: "text", value: "Flex Item" }],
		};

		const html = await render(<FlexWrapperComponent {...flexBlock} />);

		expect(html).toContain("Grid Item 1");
		expect(html).toContain("Grid Item 2");
		expect(html).toContain("Flex Item");
		expect(html).not.toContain("[object Object]");
	});
});
