import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
} from "@react-email/components";

export type InternalPasswordResetEmailProps = {
  firstName: string;
  resetUrl: string;
  locale?: "en" | "ru";
};

const translations = {
  en: {
    title: "Reset your password",
    greeting: (name: string) => `Hi ${name},`,
    message: "We received a request to reset your password. Click the button below to create a new password:",
    buttonText: "Reset Password",
    expiry: "This link will expire in 1 hour.",
    ignore: "If you didn't request a password reset, you can safely ignore this email.",
    copyright: "© 2026 Creafly. All rights reserved.",
  },
  ru: {
    title: "Сброс пароля",
    greeting: (name: string) => `Привет, ${name}!`,
    message: "Мы получили запрос на сброс пароля. Нажмите кнопку ниже, чтобы создать новый пароль:",
    buttonText: "Сбросить пароль",
    expiry: "Ссылка действительна 1 час.",
    ignore: "Если вы не запрашивали сброс пароля, просто проигнорируйте это письмо.",
    copyright: "© 2026 Creafly. Все права защищены.",
  },
};

export default function InternalPasswordResetEmail({
  firstName,
  resetUrl,
  locale = "en",
}: InternalPasswordResetEmailProps) {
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

          <Section style={{ textAlign: "center", margin: "0 0 24px" }}>
            <Button
              href={resetUrl}
              style={{
                display: "inline-block",
                backgroundColor: "#18181b",
                color: "#ffffff",
                textDecoration: "none",
                padding: "14px 32px",
                borderRadius: "8px",
                fontWeight: "500",
                fontSize: "16px",
              }}
            >
              {t.buttonText}
            </Button>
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

export { InternalPasswordResetEmail };
