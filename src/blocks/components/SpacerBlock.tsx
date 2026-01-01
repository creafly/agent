import { Section } from "@react-email/components";
import { SpacerBlock } from "@/blocks/types";

export function SpacerBlockComponent({ height = 16 }: SpacerBlock) {
  return <Section style={{ height: `${height}px` }} />;
}
