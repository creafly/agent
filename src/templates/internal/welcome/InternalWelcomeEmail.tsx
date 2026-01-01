import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Text,
  Button,
} from "@react-email/components";

export type InternalWelcomeEmailProps = {
  firstName: string;
  frontendUrl: string;
  locale?: "en" | "ru";
};

const translations = {
  en: {
    title: "Welcome to Creafly!",
    greeting: (name: string) => `Hi ${name},`,
    message: "Thank you for joining Creafly! We're excited to have you on board.",
    subMessage: "Start creating amazing email content with AI-powered tools.",
    buttonText: "Get Started",
    support: "If you have any questions, feel free to reach out to our support team.",
    copyright: "© 2026 Creafly. All rights reserved.",
  },
  ru: {
    title: "Добро пожаловать в Creafly!",
    greeting: (name: string) => `Привет, ${name}!`,
    message: "Спасибо за регистрацию в Creafly! Мы рады видеть вас среди наших пользователей.",
    subMessage: "Начните создавать потрясающий контент для писем с помощью ИИ.",
    buttonText: "Начать",
    support: "Если у вас есть вопросы, обращайтесь в нашу службу поддержки.",
    copyright: "© 2026 Creafly. Все права защищены.",
  },
};

export default function InternalWelcomeEmail({
  firstName,
  frontendUrl,
  locale = "en",
}: InternalWelcomeEmailProps) {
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
            <br />
            <br />
            {t.subMessage}
          </Text>

          <Section style={{ textAlign: "center", margin: "0 0 24px" }}>
            <Button
              href={`${frontendUrl}/workspaces`}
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
            {t.support}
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

export { InternalWelcomeEmail };
