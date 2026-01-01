import { Text, Font } from "@react-email/components";
import { ListBlock, getFontFamily } from "@/blocks/types";

export function ListBlockComponent({
  items,
  ordered = false,
  style,
}: ListBlock) {
  const ListTag = ordered ? "ol" : "ul";
  const fontSize = style?.fontSize ?? 14;
  const color = style?.color ?? "#374151";
  const fontFamily = getFontFamily(style?.fontFamily);
  const itemSpacing = style?.itemSpacing ?? 8;
  const bulletColor = style?.bulletColor ?? color;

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
      <ListTag
        style={{
          paddingLeft: style?.paddingLeft ?? 24,
          margin: style?.margin
            ? typeof style.margin === "number"
              ? `${style.margin}px`
              : style.margin
            : "8px 0",
          backgroundColor: style?.backgroundColor,
          padding: style?.padding ? `${style.padding}px` : undefined,
          borderRadius: style?.borderRadius
            ? `${style.borderRadius}px`
            : undefined,
          listStyleType: ordered ? "decimal" : "disc",
          color: bulletColor,
        }}
      >
        {items.map((item, index) => (
          <li key={index} style={{ marginBottom: `${itemSpacing}px` }}>
            <Text
              style={{
                margin: 0,
                fontSize: `${fontSize}px`,
                fontFamily,
                color,
                lineHeight: style?.lineHeight ?? 1.5,
              }}
            >
              {item}
            </Text>
          </li>
        ))}
      </ListTag>
    </>
  );
}
