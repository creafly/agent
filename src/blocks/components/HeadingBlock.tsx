import { Heading, Font } from "@react-email/components";
import { HeadingBlock, getFontFamily, toStyleObject } from "@/blocks/types";

const defaultSizes: Record<HeadingBlock["level"], number> = {
  h1: 36,
  h2: 30,
  h3: 24,
  h4: 20,
  h5: 18,
  h6: 16,
};

const defaultWeights: Record<HeadingBlock["level"], number> = {
  h1: 700,
  h2: 700,
  h3: 600,
  h4: 600,
  h5: 600,
  h6: 600,
};

export function HeadingBlockComponent({ level, text, style }: HeadingBlock) {
  const baseStyle: React.CSSProperties = {
    fontSize: `${style?.fontSize ?? defaultSizes[level]}px`,
    fontWeight: style?.fontWeight ?? defaultWeights[level],
    fontFamily: getFontFamily(style?.fontFamily),
    textAlign: style?.textAlign ?? "left",
    color: style?.color ?? "#111827",
    lineHeight: style?.lineHeight ?? 1.3,
    margin: "0 0 16px 0",
    letterSpacing: style?.letterSpacing
      ? `${style.letterSpacing}px`
      : undefined,
    textTransform: style?.textTransform,
    ...toStyleObject(undefined, style),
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
      <Heading as={level} style={baseStyle}>
        {text}
      </Heading>
    </>
  );
}
