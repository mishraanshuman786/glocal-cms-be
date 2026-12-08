import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface FacebookLeadResponse {
  id: string;
  created_time?: string;
  form_id?: string;
  ad_id?: string;
  field_data?: Array<{
    name: string;
    values?: string[];
  }>;
}

@Injectable()
export class FacebookLeadService {
  constructor(private readonly configService: ConfigService) {}

  async getLeadById(leadgenId: string, pageAccessToken: string) {
    if (!pageAccessToken) {
      throw new BadRequestException('Facebook Page access token is missing');
    }

    const version =
      this.configService.get<string>('META_GRAPH_API_VERSION') ?? 'v27.0';

    const url = new URL(`https://graph.facebook.com/${version}/${leadgenId}`);

    url.search = new URLSearchParams({
      fields: 'id,created_time,field_data,form_id,ad_id',
      access_token: pageAccessToken,
    }).toString();

    const response = await fetch(url.toString());

    const result = (await response.json()) as FacebookLeadResponse & {
      error?: {
        code?: number;
        message?: string;
      };
    };

    if (!response.ok) {
      if (result.error?.code === 100 || result.error?.code === 803) {
        throw new NotFoundException(
          'Facebook lead was not found or is no longer available',
        );
      }

      throw new BadRequestException(
        result.error?.message ?? 'Unable to retrieve Facebook lead',
      );
    }

    const fields: Record<string, string[]> = {};

    for (const field of result.field_data ?? []) {
      fields[field.name] = field.values ?? [];
    }

    return {
      id: result.id,
      formId: result.form_id ?? null,
      adId: result.ad_id ?? null,
      createdTime: result.created_time ?? null,
      fields,
      rawFieldData: result.field_data ?? [],
    };
  }
}
