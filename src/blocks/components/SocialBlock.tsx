import { Link, Img, Section, Row, Column } from "@react-email/components";
import { SocialBlock, SocialPlatform } from "@/blocks/types";

const defaultIcons: Record<SocialPlatform, string> = {
  twitter: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/twitter.svg",
  facebook: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/facebook.svg",
  instagram: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/instagram.svg",
  linkedin: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/linkedin.svg",
  youtube: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/youtube.svg",
  telegram: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/telegram.svg",
  github: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/github.svg",
  tiktok: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/tiktok.svg",
  discord: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/discord.svg",
  x: "https://cdn.jsdelivr.net/npm/simple-icons@v9/icons/x.svg",
};

export function SocialBlockComponent({ links, style }: SocialBlock) {
  const align = style?.align ?? "center";
  const iconSize = style?.iconSize ?? 24;
  const gap = style?.gap ?? 12;

  const textAlign =
    align === "center" ? "center" : align === "right" ? "right" : "left";

  return (
    <Section
      style={{
        margin: "16px 0",
        padding: style?.backgroundColor ? "12px" : undefined,
        backgroundColor: style?.backgroundColor,
        borderRadius: style?.borderRadius
          ? `${style.borderRadius}px`
          : undefined,
      }}
    >
      <Row>
        <Column style={{ textAlign }}>
          {links.map((link, index) => (
            <Link
              key={index}
              href={link.url}
              style={{
                textDecoration: "none",
                marginLeft: index > 0 ? `${gap}px` : "0",
              }}
            >
              <Img
                src={link.icon || defaultIcons[link.platform]}
                alt={link.platform}
                width={iconSize}
                height={iconSize}
                style={{
                  display: "inline-block",
                  verticalAlign: "middle",
                  opacity: 0.8,
                }}
              />
            </Link>
          ))}
        </Column>
      </Row>
    </Section>
  );
}
