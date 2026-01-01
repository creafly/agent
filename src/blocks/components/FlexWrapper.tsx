import { Row, Column, Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { FlexWrapperBlock, Block } from "@/blocks/types";

export function FlexWrapperComponent({
  direction,
  blocks,
  style,
}: FlexWrapperBlock) {
  const gap = style?.gap ?? 16;
  const isRow = direction === "row";

  const containerStyle: React.CSSProperties = {
    backgroundColor: style?.backgroundColor,
    padding: style?.padding
      ? typeof style.padding === "number"
        ? `${style.padding}px`
        : style.padding
      : undefined,
    margin: style?.margin
      ? typeof style.margin === "number"
        ? `${style.margin}px`
        : style.margin
      : undefined,
    borderRadius: style?.borderRadius ? `${style.borderRadius}px` : undefined,
    borderWidth: style?.borderWidth ? `${style.borderWidth}px` : undefined,
    borderColor: style?.borderColor,
    borderStyle: style?.borderStyle,
  };

  const getAlignment = () => {
    const align = style?.align ?? "start";
    switch (align) {
      case "center":
        return "middle";
      case "end":
        return "bottom";
      case "stretch":
        return "top";
      default:
        return "top";
    }
  };

  const getJustify = () => {
    const justify = style?.justify ?? "start";
    switch (justify) {
      case "center":
        return "center";
      case "end":
        return "right";
      case "between":
        return "left";
      case "around":
        return "center";
      default:
        return "left";
    }
  };

  if (isRow) {
    const columnWidth =
      style?.justify === "between"
        ? `${Math.floor(100 / blocks.length)}%`
        : "auto";

    return (
      <Section style={containerStyle}>
        <Row>
          {blocks.map((block: Block, index: number) => {
            const Component = BlockRenderer[block.type] as React.ComponentType<
              typeof block
            >;
            return (
              <Column
                key={index}
                style={{
                  width: columnWidth,
                  paddingRight: index < blocks.length - 1 ? `${gap}px` : "0",
                  verticalAlign: getAlignment(),
                  textAlign: getJustify(),
                }}
              >
                <Component {...block} />
              </Column>
            );
          })}
        </Row>
      </Section>
    );
  }

  return (
    <Section style={containerStyle}>
      {blocks.map((block: Block, index: number) => {
        const Component = BlockRenderer[block.type] as React.ComponentType<
          typeof block
        >;
        return (
          <div
            key={index}
            style={{
              marginBottom: index < blocks.length - 1 ? `${gap}px` : "0",
              textAlign: getJustify(),
            }}
          >
            <Component {...block} />
          </div>
        );
      })}
    </Section>
  );
}

export const FlexWrapper = FlexWrapperComponent;
