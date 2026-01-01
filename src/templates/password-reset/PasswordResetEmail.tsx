import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
  Hr,
  Img,
} from "@react-email/components";

type Props = {
  username: string;
  resetUrl: string;
  expiryHours?: number;
  brandName?: string;
  primaryColor?: string;
  logoUrl?: string;
};

export default function PasswordResetEmail({
  username,
  resetUrl,
  expiryHours = 24,
  brandName = "Our Service",
  primaryColor = "#0066cc",
  logoUrl,
}: Props) {
  return (
    <Html>
      <Head />
      <Body
        style={{ backgroundColor: "#f5f5f5", fontFamily: "Arial, sans-serif" }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            padding: "32px",
            maxWidth: "600px",
          }}
        >
          <Section style={{ textAlign: "center", marginBottom: "24px" }}>
            {logoUrl && (
              <Img
                src={logoUrl}
                alt={brandName}
                width="120"
                style={{ margin: "0 auto" }}
              />
            )}
            <Text
              style={{
                fontSize: "24px",
                fontWeight: "bold",
                color: "#333333",
                margin: "16px 0",
              }}
            >
              Password Reset Request
            </Text>
          </Section>

          <Section>
            <Text style={{ fontSize: "16px", color: "#333333" }}>
              Hi {username},
            </Text>
            <Text
              style={{ fontSize: "16px", color: "#666666", lineHeight: "1.6" }}
            >
              We received a request to reset your password. Click the button
              below to create a new password.
            </Text>
          </Section>

          <Section style={{ textAlign: "center", margin: "32px 0" }}>
            <Button
              href={resetUrl}
              style={{
                backgroundColor: primaryColor,
                color: "#ffffff",
                padding: "14px 32px",
                borderRadius: "4px",
                textDecoration: "none",
                fontWeight: "bold",
                fontSize: "16px",
              }}
            >
              Reset Password
            </Button>
          </Section>

          <Section
            style={{
              backgroundColor: "#fff8e6",
              padding: "16px",
              borderRadius: "8px",
              borderLeft: `4px solid #ffcc00`,
            }}
          >
            <Text style={{ fontSize: "14px", color: "#666666", margin: "0" }}>
              This link will expire in {expiryHours} hours. If you did not
              request a password reset, please ignore this email or contact
              support if you have concerns.
            </Text>
          </Section>

          <Section style={{ marginTop: "24px" }}>
            <Text
              style={{ fontSize: "14px", color: "#999999", lineHeight: "1.5" }}
            >
              For security reasons, please do not forward this email to anyone.
              If you did not request this password reset, your account may be at
              risk.
            </Text>
          </Section>

          <Section style={{ marginTop: "32px", textAlign: "center" }}>
            <Hr style={{ borderColor: "#eeeeee" }} />
            <Text
              style={{ fontSize: "12px", color: "#999999", marginTop: "16px" }}
            >
              If the button doesn't work, copy and paste this link into your
              browser:
            </Text>
            <Text
              style={{
                fontSize: "12px",
                color: primaryColor,
                wordBreak: "break-all",
              }}
            >
              {resetUrl}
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
