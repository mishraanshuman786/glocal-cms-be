
import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';

import { DatabaseService } from '../../database/database.service';

import {
  facebookWebhookEvents,
  facebookWebhookEventStatusEnum,
  facebookWebhookEventTypeEnum,
} from '../../database/schema';

export type FacebookWebhookEventType =
  (typeof facebookWebhookEventTypeEnum.enumValues)[number];

export type FacebookWebhookEventStatus =
  (typeof facebookWebhookEventStatusEnum.enumValues)[number];

export interface CreateFacebookWebhookEventInput {
  pageId: string;
  formId?: string | null;
  leadgenId: string;
  eventType: FacebookWebhookEventType;
  payload: Record<string, unknown>;
}

@Injectable()
export class FacebookWebhookEventsRepository {
  constructor(private readonly database: DatabaseService) {}

  async create(input: CreateFacebookWebhookEventInput) {
    const [event] = await this.database.db
      .insert(facebookWebhookEvents)
      .values({
        pageId: input.pageId,
        formId: input.formId ?? null,
        leadgenId: input.leadgenId,
        eventType: input.eventType,
        payload: input.payload,
      })
      .onConflictDoNothing({
        target: [
          facebookWebhookEvents.pageId,
          facebookWebhookEvents.leadgenId,
          facebookWebhookEvents.eventType,
        ],
      })
      .returning();

    return event ?? null;
  }

  async findById(id: string) {
    const [event] = await this.database.db
      .select()
      .from(facebookWebhookEvents)
      .where(eq(facebookWebhookEvents.id, id))
      .limit(1);

    return event ?? null;
  }

  async findByPageLeadAndEventType(
    pageId: string,
    leadgenId: string,
    eventType: FacebookWebhookEventType,
  ) {
    const [event] = await this.database.db
      .select()
      .from(facebookWebhookEvents)
      .where(
        and(
          eq(facebookWebhookEvents.pageId, pageId),
          eq(facebookWebhookEvents.leadgenId, leadgenId),
          eq(facebookWebhookEvents.eventType, eventType),
        ),
      )
      .limit(1);

    return event ?? null;
  }

  async updateStatus(
    id: string,
    status: FacebookWebhookEventStatus,
    errorMessage?: string | null,
  ) {
    const [event] = await this.database.db
      .update(facebookWebhookEvents)
      .set({
        status,
        errorMessage: errorMessage ?? null,
        processedAt: status === 'PROCESSED' ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(facebookWebhookEvents.id, id))
      .returning();

    return event ?? null;
  }
}

export type FacebookWebhookEvent =
  typeof facebookWebhookEvents.$inferSelect;
