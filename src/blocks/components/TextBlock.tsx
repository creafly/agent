import { Text, Font } from "@react-email/components";
import { TextBlock, toStyleObject } from "@/blocks/types";

export function TextBlockComponent({ value, style }: TextBlock) {
  const baseStyle: React.CSSProperties = {
    fontSize: "16px",
    lineHeight: 1.6,
    color: "#374151",
    margin: "0 0 16px 0",
  };

  const mergedStyle = {
    ...baseStyle,
    ...toStyleObject(style, style),
  };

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
      <Text style={mergedStyle}>{value}</Text>
    </>
  );
}
