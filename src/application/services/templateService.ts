import { prisma, type Template } from "@/infra/prisma";
import { Prisma } from "../../../generated/prisma/client";

type InputJsonValue = Prisma.InputJsonValue;

export interface CreateTemplateInput {
  tenantId: string;
  name: string;
  subject: string;
  template: string;
  props: InputJsonValue;
  blocks?: InputJsonValue;
}

export interface UpdateTemplateInput {
  name?: string;
  subject?: string;
  template?: string;
  props?: InputJsonValue;
  blocks?: InputJsonValue | null;
  isActive?: boolean;
}

export class TemplateService {
  async getTemplate(id: string): Promise<Template | null> {
    return prisma.template.findFirst({
      where: { id, deletedAt: null },
    });
  }

  async getTemplateIncludeDeleted(id: string): Promise<Template | null> {
    return prisma.template.findUnique({
      where: { id },
    });
  }

  async getTemplateForTenant(
    id: string,
    tenantId: string
  ): Promise<Template | null> {
    return prisma.template.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
  }

  async getTemplateForTenantIncludeDeleted(
    id: string,
    tenantId: string
  ): Promise<Template | null> {
    return prisma.template.findFirst({
      where: { id, tenantId },
    });
  }

  async listTemplatesForTenant(
    tenantId: string,
    options?: {
      isActive?: boolean;
      templateType?: string;
      offset?: number;
      limit?: number;
      includeDeleted?: boolean;
    }
  ): Promise<{ templates: Template[]; offset: number; limit: number }> {
    const offset = options?.offset ?? 0;
    const limit = options?.limit ?? 10;
    const includeDeleted = options?.includeDeleted ?? false;

    const templates = await prisma.template.findMany({
      where: {
        tenantId,
        ...(options?.isActive !== undefined && { isActive: options.isActive }),
        ...(options?.templateType && { template: options.templateType }),
        ...(!includeDeleted && { deletedAt: null }),
      },
      orderBy: { createdAt: "desc" },
      skip: offset,
      take: limit,
    });

    return {
      templates,
      offset,
      limit,
    };
  }

  async createTemplate(input: CreateTemplateInput): Promise<Template> {
    return prisma.template.create({
      data: {
        tenantId: input.tenantId,
        name: input.name,
        subject: input.subject,
        template: input.template,
        props: input.props,
        blocks: input.blocks,
      },
    });
  }

  async updateTemplate(
    id: string,
    tenantId: string,
    input: UpdateTemplateInput
  ): Promise<Template | null> {
    const existing = await this.getTemplateForTenant(id, tenantId);
    if (!existing) {
      return null;
    }

    const updateData: Prisma.TemplateUpdateInput = {};

    if (input.name) updateData.name = input.name;
    if (input.subject) updateData.subject = input.subject;
    if (input.template) updateData.template = input.template;
    if (input.props !== undefined) updateData.props = input.props;
    if (input.isActive !== undefined) updateData.isActive = input.isActive;

    if (input.blocks !== undefined) {
      if (input.blocks === null) {
        updateData.blocks = Prisma.DbNull;
      } else if (Array.isArray(input.blocks) && input.blocks.length === 0) {
        updateData.blocks = [];
      } else {
        updateData.blocks = input.blocks;
      }
    }

    return prisma.template.update({
      where: { id },
      data: updateData,
    });
  }

  async deleteTemplate(id: string, tenantId: string): Promise<boolean> {
    const existing = await this.getTemplateForTenant(id, tenantId);
    if (!existing) {
      return false;
    }

    await prisma.template.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return true;
  }

  async restoreTemplate(id: string, tenantId: string): Promise<boolean> {
    const existing = await this.getTemplateForTenantIncludeDeleted(id, tenantId);
    if (!existing || !existing.deletedAt) {
      return false;
    }

    await prisma.template.update({
      where: { id },
      data: { deletedAt: null },
    });

    return true;
  }

  async duplicateTemplate(
    id: string,
    tenantId: string,
    newName?: string
  ): Promise<Template | null> {
    const existing = await this.getTemplateForTenant(id, tenantId);
    if (!existing) {
      return null;
    }

    return prisma.template.create({
      data: {
        tenantId,
        name: newName ?? `${existing.name} (Copy)`,
        subject: existing.subject,
        template: existing.template,
        props: existing.props as InputJsonValue,
        blocks: existing.blocks as InputJsonValue | undefined,
      },
    });
  }
}

export const templateService = new TemplateService();
