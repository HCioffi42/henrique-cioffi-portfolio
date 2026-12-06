/**
 * Shared categories for articles.
 * Must match the Backend ArticleCategory enum values.
 */
export const ArticleCategory = {
    Technology: 1,
    Tutorial: 2,
    Life: 3,
    News: 4,
    Opinion: 5,
    Projects: 6,
    Culture: 7,
    Philosophy: 8,
    Psychology: 9
} as const;

export type ArticleCategory = (typeof ArticleCategory)[keyof typeof ArticleCategory];

/**
 * Human-readable labels for each category.
 */
export const ArticleCategoryLabels: Record<ArticleCategory, string> = {
    [ArticleCategory.Technology]: 'Technology',
    [ArticleCategory.Tutorial]: 'Tutorial',
    [ArticleCategory.Life]: 'Life',
    [ArticleCategory.News]: 'News',
    [ArticleCategory.Opinion]: 'Opinion',
    [ArticleCategory.Projects]: 'Projects',
    [ArticleCategory.Culture]: 'Culture',
    [ArticleCategory.Philosophy]: 'Philosophy',
    [ArticleCategory.Psychology]: 'Psychology'
};

/**
 * Helper to get a list of options for a select dropdown.
 */
export const ArticleCategoryOptions = Object.entries(ArticleCategoryLabels)
    .map(([key, label]) => ({
        value: Number(key),
        label
    }));
