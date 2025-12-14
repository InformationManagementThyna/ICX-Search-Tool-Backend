import {
  Controller,
  Post,
  Req,
  BadRequestException,
  Get,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthenticationService } from './authentication.service';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import * as crypto from 'crypto';
import { JwtAuthGuard } from './jwt-auth.guard';

@ApiTags('Authentication')
@ApiBearerAuth()
@Controller('authentication')
export class AuthenticationController {
  constructor(private readonly authenticationService: AuthenticationService) {}

  // existing direct-token login (keeps working)
  @Post('expa')
  @ApiOperation({ summary: 'Login with EXPA token' })
  @ApiResponse({ status: 200, description: 'Logged in successfully' })
  async login(@Req() req: Request) {
    const authorization = req.headers['authorization'];
    if (!authorization || typeof authorization !== 'string') {
      throw new BadRequestException(
        'Authorization header with EXPA token is required',
      );
    }

    const token = authorization.replace(/^Bearer\s+/i, '').trim();
    if (!token)
      throw new BadRequestException('Invalid Authorization header format');

    return this.authenticationService.loginWithExpaToken(token);
  }

  // 1) Backend endpoint that constructs authorize URL and redirects the browser to EXPA
  // User clicks HTML link -> browser goes here -> backend redirects to EXPA authorize
  @Get('expa/login')
  async redirectToExpa(@Res() res: Response) {
    const clientId = process.env.AUTH_CLIENT_ID;
    const redirectUri = process.env.AUTH_REDIRECT_URI;
    const gisAuthBase =
      process.env.GIS_AUTH_ENDPOINT || 'https://auth.aiesec.org';

    if (!clientId || !redirectUri) {
      return res.status(500).send('OAuth client not configured on server.');
    }

    // generate state for CSRF protection
    const state = crypto.randomBytes(20).toString('hex');

    // set short-lived cookie with state
    res.cookie('oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 5 * 60 * 1000, // 5 minutes
    });

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
    });

    const authorizeUrl = `${gisAuthBase.replace(/\/+$/, '')}/oauth/authorize?${params.toString()}`;
    return res.redirect(authorizeUrl);
  }

  // 2) Callback: EXPA redirects here with ?code=...&state=...
  @Get('expa/callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
    @Req() req: Request,
  ) {
    if (!code) {
      return res.status(400).send('Missing code');
    }

    // validate state cookie
    const cookieState = req.cookies?.oauth_state;
    if (!state || !cookieState || state !== cookieState) {
      res.clearCookie('oauth_state');
      return res.status(400).send('Invalid or missing state (possible CSRF).');
    }

    // clear state cookie
    res.clearCookie('oauth_state');

    try {
      // exchange code -> access_token
      const tokenResp =
        await this.authenticationService.exchangeCodeForToken(code);
      const access_token_from_expa = tokenResp.access_token;
      if (!access_token_from_expa) {
        return res.status(401).send('Failed to obtain access token from EXPA');
      }

      // validate and create app JWT
      const loginResult = await this.authenticationService.loginWithExpaToken(
        access_token_from_expa,
      );

      // set the app JWT as httpOnly cookie (backend-issued token)
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

      res.cookie('app_jwt', loginResult.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: Number(process.env.JWT_COOKIE_MAX_AGE_MS) || 24 * 3600 * 1000,
        sameSite: 'lax',
      });

      // redirect to frontend (the frontend can now call backend /me with credentials: include)
      return res.redirect(
        frontendUrl + (frontendUrl.includes('?') ? '&' : '?') + 'auth=success',
      );
    } catch (err: any) {
      console.error('OAuth callback error:', err);
      return res.status(500).send('OAuth callback failed');
    }
  }

  // Protected /me endpoint - returns decoded JWT payload (attached by JwtStrategy)
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@Req() req: Request) {
    // JwtStrategy validate returns object attached to req.user
    return (req as any).user;
  }
}
