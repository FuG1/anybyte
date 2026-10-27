namespace Anybyte.Validation;
public static class ConversationAccessRules
{
    public static bool Participant(Conversation conversation, User user) => conversation.BuyerId == user.Id || conversation.SellerId == user.Id || (conversation.Support && user.Staff());
}
