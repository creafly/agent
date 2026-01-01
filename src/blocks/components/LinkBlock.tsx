import { Link, Font } from "@react-email/components";
import { BlockRenderer } from "@/blocks/index";
import { LinkBlock, Block, getFontFamily } from "@/blocks/types";

/**
 * LinkBlock - базовый примитив для создания ссылок.
 * Может содержать текст или вложенные блоки (иконки, текст, и т.д.)
 *
 * Примеры использования:
 * 1. Простая текстовая ссылка: { type: "link", url: "...", text: "Click me" }
 * 2. Ссылка с иконкой: { type: "link", url: "...", children: [{ type: "icon", name: "twitter" }] }
 * 3. Социальная ссылка: FlexWrapper + несколько LinkBlock с IconBlock внутри
 */
export function LinkBlockComponent({
  url,
  text,
  children,
  style,
}: LinkBlock) {
  const linkStyle: React.CSSProperties = {
    color: style?.color ?? "#2563eb",
    fontSize: style?.fontSize ? `${style.fontSize}px` : undefined,
    fontWeight: style?.fontWeight,
    fontFamily: style?.fontFamily ? getFontFamily(style.fontFamily) : undefined,
    textDecoration: style?.textDecoration ?? "none",
    lineHeight: style?.lineHeight,
    display: style?.display ?? "inline-block",
    padding: style?.padding
      ? typeof style.padding === "number"
        ? `${style.padding}px`
        : style.padding
      : undefined,
    backgroundColor: style?.backgroundColor,
    borderRadius: style?.borderRadius ? `${style.borderRadius}px` : undefined,
    borderWidth: style?.borderWidth ? `${style.borderWidth}px` : undefined,
    borderColor: style?.borderColor,
    borderStyle: style?.borderStyle,
  };

  const hasChildren = children && children.length > 0;

  return (
    <>
      {style?.fontFamily && (
        <Font
          fontFamily={style.fontFamily}
          fallbackFontFamily="Helvetica"
          webFont={{
            url: `https://fonts.gstatic.com/s/${style.fontFamily
              .toLowerCase()
              .replace(/ /g, "")}/v1/font.woff2`,
            format: "woff2",
          }}
        />
      )}
      <Link href={url} style={linkStyle}>
        {hasChildren ? (
          <>
            {children.map((block: Block, index: number) => {
              const Component = BlockRenderer[block.type] as React.ComponentType<
                typeof block
              >;
              return <Component key={index} {...block} />;
            })}
          </>
        ) : (
          text
        )}
      </Link>
    </>
  );
}
