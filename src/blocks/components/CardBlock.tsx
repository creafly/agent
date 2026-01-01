import {
  Img,
  Text,
  Button,
  Font,
  Section,
  Row,
  Column,
} from "@react-email/components";
import { CardBlock, getFontFamily } from "@/blocks/types";

export function CardBlockComponent({
  imageUrl,
  imageAlt = "",
  title,
  description,
  ctaText,
  ctaUrl,
  layout = "vertical",
  style,
}: CardBlock) {
  const isHorizontal = layout === "horizontal";
  const titleStyle = style?.titleStyle ?? {};
  const descriptionStyle = style?.descriptionStyle ?? {};
  const ctaStyle = style?.ctaStyle ?? {};
  const imageStyle = style?.imageStyle ?? {};

  const borderStyle = style?.borderWidth
    ? `${style.borderWidth}px ${style.borderStyle ?? "solid"} ${
        style.borderColor ?? "#e5e7eb"
      }`
    : "1px solid #e5e7eb";

  const cardContent = (
    <Section
      style={{ padding: style?.padding ? `${style.padding}px` : "16px" }}
    >
      <Text
        style={{
          fontSize: titleStyle.fontSize ?? 18,
          fontWeight: titleStyle.fontWeight ?? 600,
          fontFamily: getFontFamily(titleStyle.fontFamily),
          color: titleStyle.color ?? "#111827",
          margin: "0 0 8px 0",
          lineHeight: titleStyle.lineHeight ?? 1.3,
        }}
      >
        {title}
      </Text>

      {description && (
        <Text
          style={{
            fontSize: descriptionStyle.fontSize ?? 14,
            fontFamily: getFontFamily(descriptionStyle.fontFamily),
            color: descriptionStyle.color ?? "#6b7280",
            margin: "0 0 12px 0",
            lineHeight: descriptionStyle.lineHeight ?? 1.5,
          }}
        >
          {description}
        </Text>
      )}

      {ctaUrl && ctaText && (
        <Button
          href={ctaUrl}
          style={{
            backgroundColor: ctaStyle.backgroundColor ?? "#111827",
            color: ctaStyle.color ?? "#ffffff",
            padding: ctaStyle.padding ?? "10px 20px",
            borderRadius: ctaStyle.borderRadius ?? 6,
            fontSize: ctaStyle.fontSize ?? 14,
            fontWeight: ctaStyle.fontWeight ?? 600,
            fontFamily: getFontFamily(ctaStyle.fontFamily),
            textDecoration: "none",
          }}
        >
          {ctaText}
        </Button>
      )}
    </Section>
  );

  const imageElement = imageUrl && (
    <Img
      src={imageUrl}
      alt={imageAlt}
      style={{
        width: isHorizontal
          ? imageStyle.width ?? "140px"
          : imageStyle.width ?? "100%",
        height: imageStyle.height ?? "auto",
        display: "block",
        borderRadius: imageStyle.borderRadius
          ? `${imageStyle.borderRadius}px`
          : undefined,
      }}
    />
  );

  return (
    <>
      {(titleStyle.fontFamily || descriptionStyle.fontFamily) && (
        <Font
          fontFamily={
            titleStyle.fontFamily || descriptionStyle.fontFamily || "Inter"
          }
          fallbackFontFamily="Helvetica"
          webFont={{
            url: `https://fonts.gstatic.com/s/${(
              titleStyle.fontFamily ||
              descriptionStyle.fontFamily ||
              "inter"
            )
              .toLowerCase()
              .replace(/ /g, "")}/v1/font.woff2`,
            format: "woff2",
          }}
        />
      )}
      <Section
        style={{
          backgroundColor: style?.backgroundColor ?? "#ffffff",
          border: borderStyle,
          borderRadius: style?.borderRadius ? `${style.borderRadius}px` : "8px",
          marginBottom: style?.marginBottom ?? 16,
        }}
      >
        {isHorizontal ? (
          <Row>
            {imageElement && (
              <Column
                style={{
                  width: imageStyle.width ?? "140px",
                  verticalAlign: "top",
                }}
              >
                {imageElement}
              </Column>
            )}
            <Column style={{ verticalAlign: "top" }}>{cardContent}</Column>
          </Row>
        ) : (
          <>
            {imageElement}
            {cardContent}
          </>
        )}
      </Section>
    </>
  );
}
