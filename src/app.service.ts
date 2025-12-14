import { Injectable, OnModuleInit } from '@nestjs/common';
import { Connection, ConnectionStates } from 'mongoose';
import { InjectConnection } from '@nestjs/mongoose';

@Injectable()
export class AppService implements OnModuleInit {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  onModuleInit() {
    if (this.connection.readyState === ConnectionStates.connected) {
      console.log('✅ MongoDB is connected!');
    } else {
      console.log('❌ MongoDB is NOT connected!');
    }
  }
}
