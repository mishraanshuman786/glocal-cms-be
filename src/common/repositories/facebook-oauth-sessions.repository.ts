import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

import { DatabaseService } from '../../database/database.service';
import { facebookOauthSessions } from '../../database/schema';

@Injectable()
export class FacebookOauthSessionsRepository {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async create(data: {
    stateHash: string;
    userId: string;
    expiresAt: Date;
  }) {
    const [session] = await this.database.db
      .insert(facebookOauthSessions)
      .values(data)
      .returning();

    return session;
  }

  async findByStateHash(stateHash: string) {
    const [session] = await this.database.db
      .select()
      .from(facebookOauthSessions)
      .where(
        eq(facebookOauthSessions.stateHash, stateHash),
      )
      .limit(1);

    return session ?? null;
  }

  async updateEncryptedData(
    id: string,
    encryptedData: string,
  ) {
    const [session] = await this.database.db
      .update(facebookOauthSessions)
      .set({
        encryptedData,
        updatedAt: new Date(),
      })
      .where(eq(facebookOauthSessions.id, id))
      .returning();

    return session ?? null;
  }

  async markUsed(id: string) {
    const [session] = await this.database.db
      .update(facebookOauthSessions)
      .set({
        usedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(facebookOauthSessions.id, id))
      .returning();

    return session ?? null;
  }

  async findById(id: string) {
    const [session] = await this.database.db
      .select()
      .from(facebookOauthSessions)
      .where(eq(facebookOauthSessions.id, id))
      .limit(1);

    return session ?? null;
  }
}