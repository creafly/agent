import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Hr,
} from "@react-email/components";

export type VerificationEmailProps = {
  firstName: string;
  code: string;
  locale?: "en" | "ru";
};

const translations = {
  en: {
    title: "Verify your email",
    greeting: (name: string) => `Hi ${name},`,
    message: "Use the verification code below to complete your registration:",
    expiry: "This code will expire in 15 minutes.",
    ignore: "If you didn't create an account, you can safely ignore this email.",
    copyright: "© 2026 Creafly. All rights reserved.",
  },
  ru: {
    title: "Подтвердите ваш email",
    greeting: (name: string) => `Привет, ${name}!`,
    message: "Используйте код подтверждения ниже для завершения регистрации:",
    expiry: "Код действителен 15 минут.",
    ignore: "Если вы не создавали аккаунт, просто проигнорируйте это письмо.",
    copyright: "© 2026 Creafly. Все права защищены.",
  },
};

export default function VerificationEmail({
  firstName,
  code,
  locale = "en",
}: VerificationEmailProps) {
  const t = translations[locale] || translations.en;

  return (
    <Html>
      <Head />
      <Body
        style={{
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          backgroundColor: "#f4f4f5",
          margin: 0,
          padding: "40px 20px",
        }}
      >
        <Container
          style={{
            maxWidth: "480px",
            margin: "0 auto",
            backgroundColor: "#ffffff",
            borderRadius: "12px",
            padding: "40px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
          }}
        >
          <Text
            style={{
              color: "#18181b",
              fontSize: "24px",
              fontWeight: "bold",
              margin: "0 0 24px",
            }}
          >
            {t.title}
          </Text>

          <Text
            style={{
              color: "#52525b",
              fontSize: "16px",
              lineHeight: "1.6",
              margin: "0 0 24px",
            }}
          >
            {t.greeting(firstName)}
            <br />
            <br />
            {t.message}
          </Text>

          <Section
            style={{
              backgroundColor: "#f4f4f5",
              borderRadius: "8px",
              padding: "24px",
              textAlign: "center",
              margin: "0 0 24px",
            }}
          >
            <Text
              style={{
                fontSize: "32px",
                fontWeight: "700",
                letterSpacing: "8px",
                color: "#18181b",
                margin: 0,
              }}
            >
              {code}
            </Text>
          </Section>

          <Text
            style={{
              color: "#71717a",
              fontSize: "14px",
              lineHeight: "1.5",
              margin: 0,
            }}
          >
            {t.expiry}
            <br />
            {t.ignore}
          </Text>
        </Container>

        <Text
          style={{
            textAlign: "center",
            color: "#a1a1aa",
            fontSize: "12px",
            marginTop: "24px",
          }}
        >
          {t.copyright}
        </Text>
      </Body>
    </Html>
  );
}

export { VerificationEmail };
