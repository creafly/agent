import { TextBlockComponent } from "@/blocks/components/TextBlock";
import { ImageBlockComponent } from "@/blocks/components/ImageBlock";
import { ButtonBlockComponent } from "@/blocks/components/ButtonBlock";
import { SpacerBlockComponent } from "@/blocks/components/SpacerBlock";
import { DividerBlockComponent } from "@/blocks/components/DividerBlock";
import { HeadingBlockComponent } from "@/blocks/components/HeadingBlock";
import { ListBlockComponent } from "@/blocks/components/ListBlock";
import { SocialBlockComponent } from "@/blocks/components/SocialBlock";
import { FooterBlockComponent } from "@/blocks/components/FooterBlock";
import { HeaderBlockComponent } from "@/blocks/components/HeaderBlock";
import { CardBlockComponent } from "@/blocks/components/CardBlock";
import { SectionBlockComponent } from "@/blocks/components/SectionBlock";
import { ConditionalBlockComponent } from "@/blocks/components/ConditionalBlock";
import { GridWrapperComponent } from "@/blocks/components/GridWrapper";
import { FlexWrapperComponent } from "@/blocks/components/FlexWrapper";
import { LinkBlockComponent } from "@/blocks/components/LinkBlock";
import { IconBlockComponent } from "@/blocks/components/IconBlock";
import { CardContainerBlockComponent } from "@/blocks/components/CardContainer";
import { CardHeaderBlockComponent } from "@/blocks/components/CardHeader";
import { CardContentBlockComponent } from "@/blocks/components/CardContent";
import { CardFooterBlockComponent } from "@/blocks/components/CardFooter";
import { QuoteBlockComponent } from "@/blocks/components/QuoteBlock";
import { CalloutBlockComponent } from "@/blocks/components/CalloutBlock";
import { BadgeBlockComponent } from "@/blocks/components/BadgeBlock";

import { BlockType } from "@/blocks/types";

export const BlockRenderer: Record<BlockType, React.ComponentType<any>> = {
	text: TextBlockComponent,
	image: ImageBlockComponent,
	button: ButtonBlockComponent,
	spacer: SpacerBlockComponent,
	divider: DividerBlockComponent,
	heading: HeadingBlockComponent,
	list: ListBlockComponent,
	social: SocialBlockComponent,
	footer: FooterBlockComponent,
	header: HeaderBlockComponent,
	card: CardBlockComponent,
	section: SectionBlockComponent,
	conditional: ConditionalBlockComponent,
	grid_wrapper: GridWrapperComponent,
	flex_wrapper: FlexWrapperComponent,
	link: LinkBlockComponent,
	icon: IconBlockComponent,
	card_container: CardContainerBlockComponent,
	card_header: CardHeaderBlockComponent,
	card_content: CardContentBlockComponent,
	card_footer: CardFooterBlockComponent,
	quote: QuoteBlockComponent,
	callout: CalloutBlockComponent,
	badge: BadgeBlockComponent,
};

export * from "@/blocks/types";
