import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, relation } from '@nozbe/watermelondb/decorators';
import Category from './Category';

export default class Transaction extends Model
{
    static table = 'transactions';

    @field('merchant') merchant!: string;
    @field('amount') amount!: number;
    @field('currency') currency!: string;
    @date('date') date!: Date;
    @field('category_id') categoryId!: string;
    @field('raw_ocr_text') rawOcrText!: string;
    @field('llm_confidence') llmConfidence!: number;
    @field('is_verified') isVerified!: boolean;
    @readonly @date('created_at') createdAt!: Date;
    @readonly @date('updated_at') updatedAt!: Date;

    @relation('categories', 'category_id') category!: Category;
}

