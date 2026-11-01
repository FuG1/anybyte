using Anybyte.Contracts;
namespace Anybyte.Interface;
public interface IMediaService
{
    Task<object> UploadAsync(IFormFile file, CancellationToken cancellationToken);
    Task<FileDownload> DownloadAsync(Guid id);
}
