import { Button, Font } from "@react-email/components";
import { ButtonBlock, getFontFamily } from "@/blocks/types";

export function ButtonBlockComponent({ text, url, style }: ButtonBlock) {
  const baseStyle: React.CSSProperties = {
    backgroundColor: "#000000",
    color: "#ffffff",
    padding:
      style?.paddingY && style?.paddingX
        ? `${style.paddingY}px ${style.paddingX}px`
        : "12px 24px",
    borderRadius: style?.borderRadius ?? 6,
    fontSize: style?.fontSize ?? 14,
    fontWeight: style?.fontWeight ?? 600,
    fontFamily: getFontFamily(style?.fontFamily),
    textDecoration: "none",
    display: style?.fullWidth ? "block" : "inline-block",
    textAlign: "center",
    ...(style?.borderWidth && {
      borderWidth: `${style.borderWidth}px`,
      borderStyle: "solid",
      borderColor: style?.borderColor ?? "#000000",
    }),
  };

  if (style?.backgroundColor) baseStyle.backgroundColor = style.backgroundColor;
  if (style?.color) baseStyle.color = style.color;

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
      <Button href={url} style={baseStyle}>
        {text}
      </Button>
    </>
  );
}
