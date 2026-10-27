namespace Anybyte.Interface;
public interface IAiExplanationService
{
    Task<object?> ExplainAsync(RepoFacts facts, CancellationToken ct);
}
