import { Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { SectionBlock, Block, toStyleObject } from "@/blocks/types";

export function SectionBlockComponent({ blocks, style }: SectionBlock) {
  const containerStyle: React.CSSProperties = {
    backgroundColor: style?.backgroundColor ?? "#ffffff",
    padding: style?.padding
      ? typeof style.padding === "number"
        ? `${style.padding}px`
        : style.padding
      : "16px",
    borderRadius: style?.borderRadius ? `${style.borderRadius}px` : "0",
    margin: style?.margin
      ? typeof style.margin === "number"
        ? `${style.margin}px`
        : style.margin
      : "8px 0",
    marginBottom: style?.marginBottom ? `${style.marginBottom}px` : undefined,
    ...toStyleObject(undefined, style),
  };

  return (
    <Section style={containerStyle}>
      {blocks.map((block: Block, index: number) => {
        const Component = BlockRenderer[block.type] as React.ComponentType<
          typeof block
        >;
        return <Component key={index} {...block} />;
      })}
    </Section>
  );
}
