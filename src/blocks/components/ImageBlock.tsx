import { Img, Link, Section } from "@react-email/components";
import { ImageBlock } from "@/blocks/types";

export function ImageBlockComponent({ url, alt, linkUrl, style }: ImageBlock) {
  const imageStyle: React.CSSProperties = {
    width: style?.width ?? "100%",
    height: style?.height ?? "auto",
    maxWidth: style?.maxWidth ?? "100%",
    borderRadius: style?.borderRadius ? `${style.borderRadius}px` : undefined,
    display: "block",
    margin:
      style?.alignment === "center"
        ? "0 auto"
        : style?.alignment === "right"
        ? "0 0 0 auto"
        : undefined,
  };

  const containerStyle: React.CSSProperties = {
    margin: style?.margin
      ? typeof style.margin === "number"
        ? `${style.margin}px`
        : style.margin
      : "0 0 16px 0",
    marginTop: style?.marginTop ? `${style.marginTop}px` : undefined,
    marginBottom: style?.marginBottom ? `${style.marginBottom}px` : undefined,
    padding: style?.padding
      ? typeof style.padding === "number"
        ? `${style.padding}px`
        : style.padding
      : undefined,
    backgroundColor: style?.backgroundColor,
    borderRadius: style?.borderRadius ? `${style.borderRadius}px` : undefined,
  };

  const image = <Img src={url} alt={alt} style={imageStyle} />;

  return (
    <Section style={containerStyle}>
      {linkUrl ? (
        <Link href={linkUrl} style={{ textDecoration: "none" }}>
          {image}
        </Link>
      ) : (
        image
      )}
    </Section>
  );
}
