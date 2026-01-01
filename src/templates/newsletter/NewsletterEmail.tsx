import { Html, Head, Body, Container } from "@react-email/components";
import { BlockRenderer } from "@/blocks";
import { Block } from "@/blocks/types";

type Props = {
  blocks: Block[];
};

export default function NewsletterEmail({ blocks }: Props) {
  return (
    <Html>
      <Head />
      <Body
        style={{
          backgroundColor: "#f5f5f5",
          fontFamily: "Arial, sans-serif",
          margin: 0,
          padding: "20px 0",
        }}
      >
        <Container
          style={{
            backgroundColor: "#ffffff",
            maxWidth: "600px",
            margin: "0 auto",
            padding: "24px",
            borderRadius: "8px",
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
