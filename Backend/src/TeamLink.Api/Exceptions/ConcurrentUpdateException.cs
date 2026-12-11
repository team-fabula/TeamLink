namespace TeamLink.Api.Exceptions;

public sealed class ConcurrentUpdateException : Exception
{
    public ConcurrentUpdateException(string message, Exception innerException) : base(message, innerException) { }
}
