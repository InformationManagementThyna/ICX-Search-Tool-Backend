import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PersonDocument = Person & Document;

@Schema({ timestamps: true })
export class Person {
  @Prop({ required: true, unique: true })
  expaId: number;

  @Prop()
  fullName: string;

  @Prop()
  email: string;

  @Prop({ required: true })
  lcId: number;

  @Prop({ default: 'EDITOR' })
  role: string; // ADMIN | EDITOR | VIEWER
}

export const PersonSchema = SchemaFactory.createForClass(Person);
