import { render } from "@react-email/render";
import { templates } from "@/templates";
import { EmailAgentOutput } from "@/application/ai/outputSchemas";
import { logger } from "@/core/logger";

export interface RenderOptions {
  plainText?: boolean;
  pretty?: boolean;
}

export interface PreviewResult {
  html: string;
  plainText?: string;
  subject: string;
  template: string;
  metadata: {
    renderedAt: string;
    size: number;
    blockCount?: number;
  };
}

export async function renderEmail(
  agentOutput: EmailAgentOutput,
  options: RenderOptions = {}
): Promise<string> {
  const { template, props } = agentOutput;
  const { plainText = false, pretty = true } = options;

  logger.debug({ template, plainText, pretty }, "Rendering email");

  const renderOptions = { plainText, pretty };

  switch (template) {
    case "welcome":
      const WelcomeComponent = templates.welcome;
      return await render(<WelcomeComponent {...props} />, renderOptions);
    case "media_digest":
      const MediaDigestComponent = templates.media_digest;
      return await render(<MediaDigestComponent {...props} />, renderOptions);
    case "newsletter":
      const NewsletterComponent = templates.newsletter;
      return await render(<NewsletterComponent {...props} />, renderOptions);
    case "order_confirmation":
      const OrderConfirmationComponent = templates.order_confirmation;
      return await render(<OrderConfirmationComponent {...props} />, renderOptions);
    case "password_reset":
      const PasswordResetComponent = templates.password_reset;
      return await render(<PasswordResetComponent {...props} />, renderOptions);
    default:
      throw new Error(`Unknown template: ${template as string}`);
  }
}

export async function renderEmailWithPlainText(
  agentOutput: EmailAgentOutput
): Promise<{ html: string; plainText: string }> {
  const [html, plainText] = await Promise.all([
    renderEmail(agentOutput, { plainText: false }),
    renderEmail(agentOutput, { plainText: true }),
  ]);

  return { html, plainText };
}

export async function generatePreview(
  agentOutput: EmailAgentOutput
): Promise<PreviewResult> {
  const { html, plainText } = await renderEmailWithPlainText(agentOutput);

  const blockCount =
    (agentOutput.template === "media_digest" || agentOutput.template === "newsletter") && "blocks" in agentOutput.props
      ? agentOutput.props.blocks.length
      : undefined;

  return {
    html,
    plainText,
    subject: agentOutput.subject,
    template: agentOutput.template,
    metadata: {
      renderedAt: new Date().toISOString(),
      size: html.length,
      blockCount,
    },
  };
}

export function wrapInPreviewContainer(html: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Email Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      padding: 20px;
    }
    .preview-header {
      background: #1f2937;
      color: white;
      padding: 16px 24px;
      border-radius: 8px 8px 0 0;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .preview-header h2 { font-size: 16px; font-weight: 600; }
    .preview-header .meta { font-size: 12px; opacity: 0.7; }
    .preview-container {
      max-width: 700px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
      overflow: hidden;
    }
    .preview-content {
      padding: 0;
    }
    .preview-content iframe {
      width: 100%;
      border: none;
      min-height: 600px;
    }
    .preview-toolbar {
      background: #f9fafb;
      border-top: 1px solid #e5e7eb;
      padding: 12px 24px;
      display: flex;
      gap: 12px;
    }
    .preview-toolbar button {
      padding: 8px 16px;
      border: 1px solid #d1d5db;
      border-radius: 6px;
      background: white;
      cursor: pointer;
      font-size: 14px;
    }
    .preview-toolbar button:hover {
      background: #f3f4f6;
    }
    .device-switcher {
      display: flex;
      gap: 8px;
    }
    .device-switcher button.active {
      background: #1f2937;
      color: white;
      border-color: #1f2937;
    }
  </style>
</head>
<body>
  <div class="preview-container">
    <div class="preview-header">
      <h2>Email Preview</h2>
      <span class="meta">Generated at ${new Date().toLocaleString()}</span>
    </div>
    <div class="preview-content">
      ${html}
    </div>
    <div class="preview-toolbar">
      <div class="device-switcher">
        <button class="active" data-width="100%">Desktop</button>
        <button data-width="375px">Mobile</button>
      </div>
      <button onclick="navigator.clipboard.writeText(document.querySelector('.preview-content').innerHTML)">
        Copy HTML
      </button>
    </div>
  </div>
  <script>
    document.querySelectorAll('.device-switcher button').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.device-switcher button').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelector('.preview-container').style.maxWidth = btn.dataset.width;
      });
    });
  </script>
</body>
</html>
`;
}

export async function generateInteractivePreview(
  agentOutput: EmailAgentOutput
): Promise<string> {
  const html = await renderEmail(agentOutput);
  return wrapInPreviewContainer(html);
}
