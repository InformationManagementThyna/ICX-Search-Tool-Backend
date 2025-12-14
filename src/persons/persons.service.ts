import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Person, PersonDocument } from './schemas/person.schema';

@Injectable()
export class PersonsService {
  constructor(
    @InjectModel(Person.name) private personModel: Model<PersonDocument>,
  ) {}

  async findByExpaId(expaId: number) {
    return this.personModel.findOne({ expaId }).exec();
  }

  async createOrUpdateFromExpa(person: {
    id: number;
    full_name?: string;
    email?: string;
    home_lc?: { id: number; name?: string };
  }) {
    const lcId = person.home_lc?.id ?? Number(process.env.LC_ID || 1277);
    const existing = await this.personModel
      .findOne({ expaId: person.id })
      .exec();
    if (existing) {
      existing.fullName = person.full_name ?? existing.fullName;
      existing.email = person.email ?? existing.email;
      existing.lcId = lcId;
      return existing.save();
    }
    const created = new this.personModel({
      expaId: person.id,
      fullName: person.full_name,
      email: person.email,
      lcId,
      role: 'EDITOR',
    });
    return created.save();
  }
}
