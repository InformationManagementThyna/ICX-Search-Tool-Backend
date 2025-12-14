import {
  Injectable,
  ForbiddenException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import axios from 'axios';
import { PersonsService } from '../persons/persons.service';

type TokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
};

@Injectable()
export class AuthenticationService {
  private expaEndpoint = process.env.EXPA_ENDPOINT; // GraphQL endpoint
  private gisAuthBase = process.env.GIS_AUTH_ENDPOINT; // OAuth base: https://auth.aiesec.org
  private allowedLcId = Number(process.env.LC_ID || 1277);

  constructor(
    private readonly jwtService: JwtService,
    private personsService: PersonsService,
  ) {}

  // Exchange code -> token using EXPA OAuth
  async exchangeCodeForToken(code: string): Promise<TokenResponse> {
    if (!this.gisAuthBase) {
      throw new InternalServerErrorException(
        'GIS_AUTH_ENDPOINT is not configured',
      );
    }

    const endpoint = `${this.gisAuthBase.replace(/\/+$/, '')}/oauth/token`;
    const payload = {
      grant_type: 'authorization_code',
      client_id: process.env.AUTH_CLIENT_ID,
      client_secret: process.env.AUTH_CLIENT_SECRET,
      redirect_uri: process.env.AUTH_REDIRECT_URI,
      code,
    };

    try {
      const resp = await axios.post(endpoint, payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10_000,
      });
      return resp.data as TokenResponse;
    } catch (err: any) {
      console.error(
        'exchangeCodeForToken error',
        err?.response?.data ?? err.message,
      );
      throw new UnauthorizedException(
        'Failed to exchange code for access token',
      );
    }
  }

  // IMPORTANT: EXPA GraphQL expects the raw token value in the "authorization" header (no "Bearer " prefix)
  private async fetchCurrentPersonWithToken(token: string) {
    if (!this.expaEndpoint) {
      throw new InternalServerErrorException('EXPA_ENDPOINT is not configured');
    }

    const query = `query {
      currentPerson {
        id
        full_name
        email
        home_lc { id name }
        current_offices { id name }
      }
    }`;

    try {
      const response = await axios.post(
        this.expaEndpoint,
        { query },
        {
          headers: {
            Authorization: token, // raw token exactly as returned by EXPA token endpoint (no "Bearer ")
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        },
      );

      if (response.data?.errors) {
        // GraphQL-level errors
        throw new UnauthorizedException(
          'EXPA token invalid or EXPA returned errors',
        );
      }

      return response.data?.data?.currentPerson;
    } catch (err: any) {
      if (err.response && err.response.status === 401) {
        throw new UnauthorizedException('EXPA token invalid or expired');
      }
      console.error(
        'fetchCurrentPersonWithToken error',
        err?.response?.data ?? err.message,
      );
      throw new UnauthorizedException(
        'Failed to contact EXPA to validate token',
      );
    }
  }

  // Validate token, LC check, create/update person, issue app JWT
  async loginWithExpaToken(userToken: string) {
    const person = await this.fetchCurrentPersonWithToken(userToken);
    if (!person)
      throw new UnauthorizedException('Could not fetch person from EXPA');

    const homeLcId = person.home_lc?.id ?? null;
    const offices = (person.current_offices || []).map((o) => Number(o.id));

    if (
      Number(homeLcId) !== this.allowedLcId &&
      !offices.includes(this.allowedLcId)
    ) {
      throw new ForbiddenException('User is not part of the allowed LC');
    }

    const localPerson =
      await this.personsService.createOrUpdateFromExpa(person);

    const payload = {
      sub: localPerson._id.toString(),
      expaId: localPerson.expaId,
      role: localPerson.role,
      lcId: localPerson.lcId,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      access_token: accessToken,
      user: {
        id: localPerson._id,
        email: localPerson.email,
        role: localPerson.role,
        lcId: localPerson.lcId,
      },
    };
  }
}
