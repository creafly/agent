import { Html, Body, Container } from "@react-email/components";
import { BlockRenderer } from "@/blocks";
import { Block } from "@/blocks/types";

type Props = {
  blocks: Block[];
};

export default function MediaDigestEmail({ blocks }: Props) {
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
          {blocks.map((block, i) => {
            const Component = BlockRenderer[block.type];
            return <Component key={i} {...block} />;
          })}
        </Container>
      </Body>
    </Html>
  );
}
