import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Button,
} from "@react-email/components";

type Props = {
  username: string;
  actionUrl: string;
};

export default function WelcomeEmail({ username, actionUrl }: Props) {
  return (
    <Html>
      <Head />
      <Body style={{ backgroundColor: "#f5f5f5" }}>
        <Container>
          <Text>Привет, {username}!</Text>
          <Text>Добро пожаловать в наш сервис.</Text>
          <Button href={actionUrl}>Перейти</Button>
        </Container>
      </Body>
    </Html>
  );
}
