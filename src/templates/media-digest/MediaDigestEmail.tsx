import { Html, Body, Container, Text } from "@react-email/components";
import { BlockRenderer } from "@/blocks";
import { Block } from "@/blocks/types";

type Props = {
  username: string;
  blocks: Block[];
};

export default function MediaDigestEmail({ username, blocks }: Props) {
  return (
    <Html>
      <Body
        style={{
          backgroundColor: "#f3f4f6",
          margin: 0,
          padding: "20px 0",
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            padding: "24px",
            borderRadius: "8px",
            maxWidth: "600px",
            margin: "0 auto",
          }}
        >
          <Text
            style={{
              fontSize: "16px",
              fontWeight: 600,
              marginBottom: "16px",
              color: "#111827",
            }}
          >
            Привет, {username} 👋
          </Text>

          {blocks.map((block, i) => {
            const Component = BlockRenderer[block.type];
            return <Component key={i} {...block} />;
          })}
        </Container>
      </Body>
    </Html>
  );
}
