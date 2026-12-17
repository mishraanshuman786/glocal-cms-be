
import { Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";

import { DatabaseService } from "../../database/database.service";
import { googleAdsOauthSessions } from "../../database/schema";

@Injectable()
export class GoogleAdsOauthSessionsRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async create(data: {
    stateHash: string;
    userId: string;
    expiresAt: Date;
  }) {
    const [session] = await this.database.db
      .insert(googleAdsOauthSessions)
      .values(data)
      .returning();

    return session;
  }

  async findByStateHash(stateHash: string) {
    const [session] = await this.database.db
      .select()
      .from(googleAdsOauthSessions)
      .where(
        eq(googleAdsOauthSessions.stateHash, stateHash),
      )
      .limit(1);

    return session ?? null;
  }

  async updateEncryptedData(
    id: string,
    encryptedData: string,
  ) {
    const [session] = await this.database.db
      .update(googleAdsOauthSessions)
      .set({
        encryptedData,
        updatedAt: new Date(),
      })
      .where(eq(googleAdsOauthSessions.id, id))
      .returning();

    return session ?? null;
  }

  async markUsed(id: string) {
    const [session] = await this.database.db
      .update(googleAdsOauthSessions)
      .set({
        usedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(googleAdsOauthSessions.id, id))
      .returning();

    return session ?? null;
  }

  async findById(id: string) {
    const [session] = await this.database.db
      .select()
      .from(googleAdsOauthSessions)
      .where(eq(googleAdsOauthSessions.id, id))
      .limit(1);

    return session ?? null;
  }

  async updateExpiresAt(id: string, expiresAt: Date) {
  const [session] = await this.database.db
    .update(googleAdsOauthSessions)
    .set({
      expiresAt,
      updatedAt: new Date(),
    })
    .where(eq(googleAdsOauthSessions.id, id))
    .returning();

  return session ?? null;
}
}
