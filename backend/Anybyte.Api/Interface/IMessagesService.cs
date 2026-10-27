namespace Anybyte.Interface;
public interface IMessagesService
{
    Task<object> GetHistoryAsync(Guid id);
    Task<object> SendAsync(Guid id, TextRequest request);
    Task AcceptOfferAsync(Guid id);
}
