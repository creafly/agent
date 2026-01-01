import {
  Text,
  Link,
  Font,
  Section,
  Row,
  Column,
} from "@react-email/components";
import { FooterBlock, getFontFamily } from "@/blocks/types";

export function FooterBlockComponent({
  companyName,
  address,
  unsubscribeUrl,
  unsubscribeText = "Unsubscribe",
  links = [],
  style,
}: FooterBlock) {
  const textColor = style?.textColor ?? "#9ca3af";
  const linkColor = style?.linkColor ?? "#6b7280";
  const fontSize = style?.fontSize ?? 12;
  const fontFamily = getFontFamily(style?.fontFamily);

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
      <Section
        style={{
          marginTop: style?.marginTop ?? 32,
          paddingTop: style?.paddingTop ?? 24,
          padding: style?.padding ? `${style.padding}px` : undefined,
          borderTop: style?.borderWidth
            ? `${style.borderWidth}px solid ${style.borderColor ?? "#e5e7eb"}`
            : "1px solid #e5e7eb",
          textAlign: "center",
          backgroundColor: style?.backgroundColor,
          borderRadius: style?.borderRadius
            ? `${style.borderRadius}px`
            : undefined,
        }}
      >
        {links.length > 0 && (
          <Row style={{ marginBottom: "16px" }}>
            <Column style={{ textAlign: "center" }}>
              {links.map((link, index) => (
                <span key={index}>
                  <Link
                    href={link.url}
                    style={{
                      color: linkColor,
                      fontSize: `${fontSize}px`,
                      fontFamily,
                      textDecoration: "underline",
                    }}
                  >
                    {link.text}
                  </Link>
                  {index < links.length - 1 && (
                    <span style={{ color: textColor, margin: "0 8px" }}>|</span>
                  )}
                </span>
              ))}
            </Column>
          </Row>
        )}

        <Text
          style={{
            color: textColor,
            fontSize: `${fontSize}px`,
            fontFamily,
            margin: "8px 0",
          }}
        >
          {companyName}
        </Text>

        {address && (
          <Text
            style={{
              color: textColor,
              fontSize: `${fontSize - 1}px`,
              fontFamily,
              margin: "4px 0",
            }}
          >
            {address}
          </Text>
        )}

        {unsubscribeUrl && (
          <Link
            href={unsubscribeUrl}
            style={{
              color: textColor,
              fontSize: `${fontSize - 1}px`,
              fontFamily,
              textDecoration: "underline",
            }}
          >
            {unsubscribeText}
          </Link>
        )}
      </Section>
    </>
  );
}
