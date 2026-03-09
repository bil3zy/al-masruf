import { Model, Query } from '@nozbe/watermelondb';
import { field, children } from '@nozbe/watermelondb/decorators';
import Transaction from './Transaction';

export default class Category extends Model
{
    static table = 'categories';

    @field('name_en') nameEn!: string;
    @field('name_ar') nameAr!: string;
    @field('icon') icon!: string;
    @field('color') color!: string;
    @field('monthly_budget') monthlyBudget!: number;

    @children('transactions') transactions!: Query<Transaction>;
}

