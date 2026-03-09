import { Model } from '@nozbe/watermelondb';
import { field, date } from '@nozbe/watermelondb/decorators';

export default class LearningHistory extends Model
{
    static table = 'learning_history';

    @field('original_text') originalText!: string;
    @field('corrected_merchant') correctedMerchant!: string;
    @field('corrected_category_id') correctedCategoryId!: string;
    @field('correction_type') correctionType!: string;
    @date('timestamp') timestamp!: Date;
}

