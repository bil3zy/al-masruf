import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export default class MerchantAlias extends Model
{
    static table = 'merchant_aliases';

    @field('alias_text') aliasText!: string;
    @field('canonical_name') canonicalName!: string;
    @field('category_id') categoryId!: string;
}

