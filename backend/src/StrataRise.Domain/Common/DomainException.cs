namespace StrataRise.Domain.Common;

/// <summary>
/// Represents a domain rule violation that maps to HTTP 400/422 ProblemDetails.
/// </summary>
public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(string message, string code = "domain_error")
        : base(message)
    {
        Code = code;
    }
}
