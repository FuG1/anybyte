namespace Anybyte.Interface;
public interface IProjectMapper
{
    Task<ProjectResponse> ToResponseAsync(Project project, bool owner = false);
}
