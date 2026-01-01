import { Row, Column, Section } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { GridWrapperBlock, Block } from "@/blocks/types";

export function GridWrapperComponent({
  columns,
  blocks,
  style,
}: GridWrapperBlock) {
  const rows: Block[][] = [];
  for (let i = 0; i < blocks.length; i += columns) {
    rows.push(blocks.slice(i, i + columns));
  }

  const columnWidth = `${Math.floor(100 / columns)}%`;
  const gap = style?.gap ?? 16;

  return (
    <Section
      style={{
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
        borderRadius: style?.borderRadius
          ? `${style.borderRadius}px`
          : undefined,
        borderWidth: style?.borderWidth ? `${style.borderWidth}px` : undefined,
        borderColor: style?.borderColor,
        borderStyle: style?.borderStyle,
      }}
    >
      {rows.map((rowBlocks, rowIndex) => (
        <Row
          key={rowIndex}
          style={{
            marginBottom: rowIndex < rows.length - 1 ? `${gap}px` : "0",
          }}
        >
          {rowBlocks.map((block: Block, colIndex: number) => {
            const Component = BlockRenderer[block.type] as React.ComponentType<
              typeof block
            >;
            return (
              <Column
                key={colIndex}
                style={{
                  width: columnWidth,
                  paddingRight:
                    colIndex < rowBlocks.length - 1 ? `${gap / 2}px` : "0",
                  paddingLeft: colIndex > 0 ? `${gap / 2}px` : "0",
                  verticalAlign: "top",
                }}
              >
                <Component {...block} />
              </Column>
            );
          })}
          {rowBlocks.length < columns &&
            Array.from({ length: columns - rowBlocks.length }).map((_, i) => (
              <Column key={`empty-${i}`} style={{ width: columnWidth }} />
            ))}
        </Row>
      ))}
    </Section>
  );
}

export const GridWrapper = GridWrapperComponent;
