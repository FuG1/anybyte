namespace Anybyte.Interface;
public interface IReportsService
{
    Task CreateAsync(ReportRequest request);
}
