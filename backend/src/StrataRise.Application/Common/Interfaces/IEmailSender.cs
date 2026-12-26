namespace StrataRise.Application.Common.Interfaces;

public sealed record EmailMessage(
    string ToAddress,
    string Subject,
    string BodyText,
    string? BodyHtml = null);

public interface IEmailSender
{
    Task<bool> SendAsync(EmailMessage message, CancellationToken cancellationToken = default);
}
