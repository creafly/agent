import {
  Img,
  Link,
  Text,
  Font,
  Row,
  Column,
  Section,
} from "@react-email/components";
import { HeaderBlock, getFontFamily } from "@/blocks/types";

export function HeaderBlockComponent({
  logoUrl,
  logoAlt = "Logo",
  logoWidth = 120,
  title,
  navLinks = [],
  style,
}: HeaderBlock) {
  const align = style?.align ?? "left";
  const titleStyle = style?.titleStyle ?? {};
  const navLinkStyle = style?.navLinkStyle ?? {};

  const textAlign =
    align === "center" ? "center" : align === "right" ? "right" : "left";

  return (
    <>
      {titleStyle.fontFamily && (
        <Font
          fontFamily={titleStyle.fontFamily}
          fallbackFontFamily="Helvetica"
          webFont={{
            url: `https://fonts.gstatic.com/s/${titleStyle.fontFamily
              .toLowerCase()
              .replace(/ /g, "")}/v1/font.woff2`,
            format: "woff2",
          }}
        />
      )}
      <Section
        style={{
          padding: style?.padding ? `${style.padding}px` : "16px 0",
          marginBottom: style?.marginBottom
            ? `${style.marginBottom}px`
            : "24px",
          borderBottom: style?.borderWidth
            ? `${style.borderWidth}px solid ${style.borderColor ?? "#e5e7eb"}`
            : "1px solid #e5e7eb",
          backgroundColor: style?.backgroundColor,
          borderRadius: style?.borderRadius
            ? `${style.borderRadius}px`
            : undefined,
        }}
      >
        <Row>
          <Column style={{ textAlign }}>
            {logoUrl && (
              <Img
                src={logoUrl}
                alt={logoAlt}
                width={logoWidth}
                style={{
                  display: "inline-block",
                  verticalAlign: "middle",
                  marginRight: title ? "12px" : "0",
                }}
              />
            )}
            {title && (
              <Text
                style={{
                  display: "inline-block",
                  verticalAlign: "middle",
                  fontSize: titleStyle.fontSize ?? 20,
                  fontWeight: titleStyle.fontWeight ?? 700,
                  fontFamily: getFontFamily(titleStyle.fontFamily),
                  color: titleStyle.color ?? "#111827",
                  margin: 0,
                  letterSpacing: titleStyle.letterSpacing
                    ? `${titleStyle.letterSpacing}px`
                    : undefined,
                }}
              >
                {title}
              </Text>
            )}
          </Column>
          {navLinks.length > 0 && align !== "center" && (
            <Column style={{ textAlign: "right" }}>
              {navLinks.map((link, index) => (
                <Link
                  key={index}
                  href={link.url}
                  style={{
                    color: navLinkStyle.color ?? "#4b5563",
                    fontSize: "14px",
                    fontWeight: navLinkStyle.fontWeight ?? 500,
                    textDecoration: navLinkStyle.textDecoration ?? "none",
                    marginLeft: index > 0 ? "16px" : "0",
                  }}
                >
                  {link.text}
                </Link>
              ))}
            </Column>
          )}
        </Row>
      </Section>
    </>
  );
}
