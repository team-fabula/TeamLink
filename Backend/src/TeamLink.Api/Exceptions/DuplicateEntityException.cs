namespace TeamLink.Api.Exceptions;

public sealed class DuplicateEntityException : Exception
{
    public DuplicateEntityException() : base("A record with the same unique key already exists.") { }
    public DuplicateEntityException(string message) : base(message) { }
    public DuplicateEntityException(string message, Exception innerException) : base(message, innerException) { }
}