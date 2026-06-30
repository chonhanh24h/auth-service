import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true })
export class User extends Document {
  @Prop({ default: 1 })
  permission: number; // 1: user | 2: admin (root) | 3: admin - module DREAM

  @Prop({ type: [String], default: [] })
  role: string[];

  @Prop({ type: [Object], default: [] })
  roleDetail: any[];

  @Prop()
  email: string;

  @Prop()
  password?: string;

  @Prop()
  phone: string;

  @Prop()
  name: string;

  @Prop()
  surname: string;

  @Prop()
  birthday: Date;

  @Prop({ default: 1 })
  gender: number;

  @Prop()
  province: string;

  @Prop()
  provinceID: string;

  @Prop()
  address: string;

  @Prop({ type: [String], default: [] })
  favorite: string[];

  @Prop({
    type: [
      {
        title: String,
        url: String,
      },
    ],
    default: [],
  })
  search: { title: string; url: string }[];

  @Prop({ default: 1 })
  user_type: number; // 1: personal | 2: company | 3: admin - module D

  @Prop({ default: 1 })
  status: number; // 1: active | 0: block

  @Prop()
  forgotToken: string;

  @Prop()
  forgotExpries: Date;

  @Prop({ default: 0 })
  money: number;

  @Prop({ default: false })
  module_DREAM: boolean;
}

export const UserSchema = SchemaFactory.createForClass(User);

UserSchema.index({ email: 1 });