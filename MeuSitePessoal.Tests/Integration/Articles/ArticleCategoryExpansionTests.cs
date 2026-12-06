using System.Net.Http.Json;
using MeuSitePessoal.Application.Articles.Commands.CreateArticle;
using MeuSitePessoal.Domain.Entities;
using Xunit;

namespace MeuSitePessoal.Tests.Integration.Articles;

/// <summary>
/// Covers the categories added by roadmap Track 22.1. Each one is created through the API,
/// stored in PostgreSQL and read back, both by id and through the category filter.
/// </summary>
/// <remarks>
/// The numbers are part of the contract: the frontend maps categories by number, while EF
/// persists the enum name as a string. The tests pin both, so renaming or renumbering a value
/// breaks them instead of silently breaking stored articles or the frontend labels.
/// </remarks>
public class ArticleCategoryExpansionTests : BaseIntegrationTest
{
    private record ArticleResponse(Guid Id, string TitleEn, ArticleCategory Category);
    private record SummaryResponse(Guid Id, ArticleCategory Category);
    private record PagedSummaryResponse(List<SummaryResponse> Items, int TotalCount);

    [Theory]
    [InlineData(7, "Culture")]
    [InlineData(8, "Philosophy")]
    [InlineData(9, "Psychology")]
    public async Task CreateAndRead_WithNewCategory_ShouldRoundTrip(int value, string expectedName)
    {
        // Arrange
        var category = (ArticleCategory)value;
        Assert.Equal(expectedName, category.ToString());

        await AuthenticateAsync();
        var command = new CreateArticleCommand(
            $"{expectedName} article", $"Artigo de {expectedName}",
            "Content", "Conteúdo",
            "Summary", "Resumo",
            category, new List<string> { "category-test" });

        // Act
        var createResponse = await _client.PostAsJsonAsync("/api/articles", command);
        createResponse.EnsureSuccessStatusCode();
        var id = await createResponse.Content.ReadFromJsonAsync<Guid>();

        _client.DefaultRequestHeaders.Authorization = null;
        var article = await _client.GetFromJsonAsync<ArticleResponse>($"/api/articles/{id}");
        var filtered = await _client.GetFromJsonAsync<PagedSummaryResponse>($"/api/articles/summaries?category={value}");

        // Assert
        Assert.NotNull(article);
        Assert.Equal(category, article.Category);

        Assert.NotNull(filtered);
        var summary = Assert.Single(filtered.Items);
        Assert.Equal(id, summary.Id);
        Assert.Equal(category, summary.Category);
    }
}
