import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Row,
  Column,
  Text,
  Button,
  Hr,
  Img,
  Link,
} from "@react-email/components";

type Article = {
  title: string;
  excerpt: string;
  url: string;
  imageUrl?: string;
  category?: string;
};

type Props = {
  subscriberName?: string;
  issueNumber?: string;
  date: string;
  articles: Article[];
  unsubscribeUrl: string;
  brandName?: string;
  primaryColor?: string;
  logoUrl?: string;
  tagline?: string;
};

export default function NewsletterEmail({
  subscriberName,
  issueNumber,
  date,
  articles,
  unsubscribeUrl,
  brandName = "Newsletter",
  primaryColor = "#0066cc",
  logoUrl,
  tagline = "Your weekly digest",
}: Props) {
  return (
    <Html>
      <Head />
      <Body
        style={{ backgroundColor: "#f5f5f5", fontFamily: "Arial, sans-serif" }}
      >
        <Container style={{ backgroundColor: "#ffffff", maxWidth: "600px" }}>
          <Section
            style={{
              backgroundColor: primaryColor,
              padding: "24px",
              textAlign: "center",
            }}
          >
            {logoUrl ? (
              <Img
                src={logoUrl}
                alt={brandName}
                width="150"
                style={{ margin: "0 auto" }}
              />
            ) : (
              <Text
                style={{
                  fontSize: "28px",
                  fontWeight: "bold",
                  color: "#ffffff",
                  margin: "0",
                }}
              >
                {brandName}
              </Text>
            )}
            <Text
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.8)",
                margin: "8px 0 0 0",
              }}
            >
              {tagline}
            </Text>
          </Section>

          <Section
            style={{ padding: "24px", borderBottom: "1px solid #eeeeee" }}
          >
            <Row>
              <Column>
                {subscriberName && (
                  <Text
                    style={{ fontSize: "16px", color: "#333333", margin: "0" }}
                  >
                    Hi {subscriberName},
                  </Text>
                )}
                <Text
                  style={{
                    fontSize: "14px",
                    color: "#666666",
                    margin: "8px 0 0 0",
                  }}
                >
                  {issueNumber && `Issue #${issueNumber} • `}
                  {date}
                </Text>
              </Column>
            </Row>
          </Section>

          <Section style={{ padding: "0 24px" }}>
            {articles.map((article, index) => (
              <Section
                key={index}
                style={{
                  padding: "24px 0",
                  borderBottom:
                    index < articles.length - 1 ? "1px solid #eeeeee" : "none",
                }}
              >
                {article.category && (
                  <Text
                    style={{
                      fontSize: "12px",
                      color: primaryColor,
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      margin: "0 0 8px 0",
                    }}
                  >
                    {article.category}
                  </Text>
                )}
                <Row>
                  {article.imageUrl && (
                    <Column style={{ width: "120px", paddingRight: "16px" }}>
                      <Img
                        src={article.imageUrl}
                        alt={article.title}
                        width="120"
                        style={{ borderRadius: "4px" }}
                      />
                    </Column>
                  )}
                  <Column>
                    <Link href={article.url} style={{ textDecoration: "none" }}>
                      <Text
                        style={{
                          fontSize: "18px",
                          fontWeight: "bold",
                          color: "#333333",
                          margin: "0 0 8px 0",
                        }}
                      >
                        {article.title}
                      </Text>
                    </Link>
                    <Text
                      style={{
                        fontSize: "14px",
                        color: "#666666",
                        lineHeight: "1.5",
                        margin: "0 0 12px 0",
                      }}
                    >
                      {article.excerpt}
                    </Text>
                    <Link
                      href={article.url}
                      style={{
                        fontSize: "14px",
                        color: primaryColor,
                        fontWeight: "bold",
                        textDecoration: "none",
                      }}
                    >
                      Read more &rarr;
                    </Link>
                  </Column>
                </Row>
              </Section>
            ))}
          </Section>

          <Section
            style={{
              padding: "32px 24px",
              textAlign: "center",
              backgroundColor: "#f9f9f9",
            }}
          >
            <Text
              style={{
                fontSize: "16px",
                color: "#333333",
                margin: "0 0 16px 0",
              }}
            >
              Enjoyed this newsletter?
            </Text>
            <Button
              href="#"
              style={{
                backgroundColor: primaryColor,
                color: "#ffffff",
                padding: "12px 24px",
                borderRadius: "4px",
                textDecoration: "none",
                fontWeight: "bold",
              }}
            >
              Share with Friends
            </Button>
          </Section>

          <Section style={{ padding: "24px", textAlign: "center" }}>
            <Hr style={{ borderColor: "#eeeeee", margin: "0 0 24px 0" }} />
            <Text style={{ fontSize: "12px", color: "#999999", margin: "0" }}>
              You received this email because you subscribed to {brandName}.
            </Text>
            <Text
              style={{
                fontSize: "12px",
                color: "#999999",
                margin: "8px 0 0 0",
              }}
            >
              <Link href={unsubscribeUrl} style={{ color: "#999999" }}>
                Unsubscribe
              </Link>
              {" | "}
              <Link href="#" style={{ color: "#999999" }}>
                Update Preferences
              </Link>
            </Text>
            <Text
              style={{ fontSize: "12px", color: "#999999", marginTop: "16px" }}
            >
              &copy; {new Date().getFullYear()} {brandName}. All rights
              reserved.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
