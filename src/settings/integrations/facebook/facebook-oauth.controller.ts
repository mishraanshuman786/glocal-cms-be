
import {
  BadRequestException,
  Controller,
  Get,
  Post,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";

import type { Request, Response } from "express";

import { JwtAuthGuard } from "../../../common/guards/jwt-auth.guard";
import { FacebookOauthService } from "./facebook-oauth.service";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
    roleId: string;
    roleName: string;
  };
}

@Controller("integrations/facebook")
export class FacebookOauthController {
  constructor(
    private readonly facebookOauthService: FacebookOauthService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get("connect")
  async connect(@Req() request: AuthenticatedRequest) {
    return this.facebookOauthService.startOAuth(
  request.user.id,
);
  }

  // Public endpoint: Meta redirects here.
  @Get("callback")
  async callback(
    @Query("code") code: string,
    @Query("state") state: string,
    @Query("error") error: string,
    @Query("error_description") errorDescription: string,
    @Res() response: Response,
  ) {
    if (error) {
      const frontendUrl =
        process.env.FRONTEND_URL ??
        "http://localhost:3000";

      return response.redirect(
        `${frontendUrl}/settings/integrations/facebook?oauthError=${encodeURIComponent(
          errorDescription || error,
        )}`,
      );
    }

    if (!code || !state) {
      throw new BadRequestException(
        "Facebook callback is missing code or state",
      );
    }

    const result =
      await this.facebookOauthService.handleCallback(
        code,
        state,
      );

    return response.redirect(result.redirectUrl);
  }

  @UseGuards(JwtAuthGuard)
  @Get("pages")
  async getPages(
    @Req() request: AuthenticatedRequest,
    @Query("sessionId") sessionId: string,
  ) {
   return this.facebookOauthService.getPages(
  request.user.id,
  sessionId,
);
  }

  @UseGuards(JwtAuthGuard)
  @Post("select-page")
  async selectPage(
    @Req() request: AuthenticatedRequest,
    @Body()
    body: {
      sessionId: string;
      pageId: string;
      enquirySourceId: string;
      name?: string;
    },
  ) {
   return this.facebookOauthService.connectPage(
  request.user.id,
  body,
);
  }
}
