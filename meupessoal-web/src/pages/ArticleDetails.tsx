import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DeleteModal } from '../components/DeleteModal';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { deleteArticle, getArticleById, getRelatedArticles } from '../services/articleService';
import type { Article } from '../models/Article';
import type { ArticleSummary } from '../models/ArticleSummary';
import { SEO } from '../components/SEO';
import { ArticleCard } from '../components/ArticleCard';
import { CommentSection } from '../components/CommentSection';
import { PermissionGate } from '../components/PermissionGate';
import { getCategoryKey } from '../util/categoryMapping';

/**
 * Custom hook to handle article data fetching logic and related articles.
 */
const useArticle = (id: string | undefined) => {
    const { t } = useTranslation();
    const [article, setArticle] = useState<Article | null>(null);
    const [related, setRelated] = useState<ArticleSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchArticleData = async () => {
            if (!id) return;
            setLoading(true);
            try {
                const [articleData, relatedData] = await Promise.all([
                    getArticleById(id),
                    getRelatedArticles(id)
                ]);
                setArticle(articleData);
                setRelated(relatedData);
            } catch (err) {
                console.error("Error fetching article details:", err);
                setError(t('common.error'));
            } finally {
                setLoading(false);
            }
        };

        void fetchArticleData();
    }, [id, t]);

    return { article, related, loading, error };
};

/**
 * Component that renders the article header containing the title and publication date.
 */
const ArticleHeader = ({ title, createdAt, category }: { title: string; createdAt: string; category: number }) => {
    const { t, i18n } = useTranslation();
    
    // Localized category mapping
    const getCategoryLabel = (cat: number) => {
        const categories: Record<number, string> = {
            1: t('categories.technology'),
            2: t('categories.tutorial'),
            3: t('categories.life'),
            4: t('categories.news'),
            5: t('categories.opinion'),
            6: t('categories.projects'),
            7: t('categories.culture'),
            8: t('categories.philosophy'),
            9: t('categories.psychology')
        };
        return categories[cat] || t('categories.technology');
    };

    return (
        <header className="mb-10">
            <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-500 text-xs font-bold uppercase tracking-wider rounded-md">
                    {getCategoryLabel(category)}
                </span>
                <span className="text-gray-300 dark:text-slate-700">|</span>
                <p className="text-sm text-gray-500 dark:text-slate-400 font-medium">
                    {new Date(createdAt).toLocaleDateString(i18n.language)}
                </p>
            </div>
            <h1 className="text-4xl font-extrabold text-gray-900 dark:text-slate-100 mb-4 tracking-tight leading-tight">
                {title}
            </h1>
        </header>
    );
};

/**
 * Main Page component for Article Details.
 */
export const ArticleDetails = () => {
    const { t } = useTranslation();
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { article, related, loading, error } = useArticle(id);

    // React Router gives the first page loaded in a tab the key 'default'. In that case the
    // article was opened from an outside link and history.back would leave the site, so the
    // button goes to the home list instead. Otherwise it returns to the list page the
    // visitor came from, keeping its filters and pagination.
    const handleBackToList = () => {
        if (location.key === 'default') navigate('/');
        else navigate(-1);
    };
    const [isModalOpen, setIsModalOpen] = useState(false);

    const handleDelete = async () => {
        if (!id) return;
        try {
            await deleteArticle(id);
            navigate('/admin/dashboard');
        } catch (err) {
            console.error("Failed to delete article", err);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;
    if (error || !article) return <div className="p-8 text-center text-red-500">{error || t('common.error')}</div>;

    // SEO specific derived data
    const content = article.content || '';
    const description = content.substring(0, 160).replace(/[#*`]/g, '').trim() + '...';
    const keywords = article.tags.join(', ');

    return (
        <div className="max-w-3xl mx-auto p-8 animate-in fade-in duration-500">
            <SEO
                title={article.title}
                description={description}
                keywords={keywords}
                type="article"
                articleData={{
                    publishedTime: article.createdAt,
                    tags: article.tags,
                    section: t(`categories.${getCategoryKey(article.category)}`)
                }}
            />

            <button
                onClick={handleBackToList}
                className="mb-8 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium
                            flex items-center gap-2 transition-colors focus:outline-none cursor-pointer">
                &larr; {t('article.backToList')}
            </button>

            <PermissionGate requiredRole="Admin">
                <div className="flex gap-3 mb-6">
                    <Link
                        to={`/admin/articles/edit/${article.id}`}
                        className="bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-500 px-4 py-2 rounded-lg font-bold text-sm hover:bg-amber-100 dark:hover:bg-amber-900/50 transition">
                        {t('article.edit')}
                    </Link>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-500 px-4 py-2 rounded-lg font-bold text-sm hover:bg-red-100 dark:hover:bg-red-900/50 transition cursor-pointer">
                        {t('common.delete')}
                    </button>
                </div>
            </PermissionGate>

            <ArticleHeader
                title={article.title}
                createdAt={article.createdAt}
                category={article.category}
            />

            <MarkdownRenderer content={article.content} />

            <footer className="mt-12 pt-8 border-t border-gray-100 dark:border-slate-800 flex flex-wrap gap-2">
                {article.tags.map(tag => (
                    <button
                        key={tag}
                        onClick={() => navigate(`/?tags=${tag.toLowerCase()}`)}
                        className="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 px-3 py-1 
                                    rounded-full text-xs font-semibold capitalize tracking-wider 
                                    hover:bg-indigo-100 dark:hover:bg-indigo-900/50 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors cursor-pointer 
                                    focus:outline-none focus:ring-2 focus:ring-indigo-500">
                        #{tag}
                    </button>
                ))}
            </footer>

            {related.length > 0 && (
                <section className="mt-20 pt-12 border-t border-gray-100 dark:border-slate-800">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100 mb-8 flex items-center gap-3">
                        <svg className="w-6 h-6 text-indigo-600 dark:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        {t('article.related')}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {related.map(item => (
                            <ArticleCard key={item.id} article={item} />
                        ))}
                    </div>
                </section>
            )}

            <DeleteModal
                isOpen={isModalOpen}
                title={article.title}
                onConfirm={handleDelete}
                onCancel={() => setIsModalOpen(false)} />

            <div className="mt-16">
                <CommentSection articleId={article.id} />
            </div>
        </div>
    );
};