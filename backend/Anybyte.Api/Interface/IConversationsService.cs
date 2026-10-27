namespace Anybyte.Interface;
public interface IConversationsService
{
    Task<object> GetAllAsync();
    Task<object> CreateAsync(ConversationRequest request);
    Task<object> GetAsync(Guid id);
}
